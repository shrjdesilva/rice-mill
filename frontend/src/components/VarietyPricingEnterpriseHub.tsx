import { useCallback, useEffect, useState } from 'react';
import { FarmersAPI, M12PricingEnterpriseAPI } from '../services/endpoints';

interface Props {
  varieties: Array<{ id: string; variety_code: string; name: string; status: string }>;
  currentUserId?: string;
  onNotify: (msg: string, type: 'success' | 'error') => void;
  onRefresh: () => void;
}

export function VarietyPricingEnterpriseHub({
  varieties,
  currentUserId,
  onNotify,
  onRefresh,
}: Props) {
  const [tab, setTab] = useState<
    'simulator' | 'grades' | 'moisture' | 'location' | 'agreements' | 'history'
  >('simulator');
  const [dash, setDash] = useState<any>(null);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [simResult, setSimResult] = useState<any>(null);

  const [simForm, setSimForm] = useState({
    variety_id: '',
    quantity_kg: '1000',
    grade_code: '',
    moisture_pct: '15.5',
    district: '',
    farmer_id: '',
  });

  const [gradeForm, setGradeForm] = useState({
    grade_code: 'GRADE-A',
    grade_name: 'Grade A Premium Clean',
    adjustment_method: 'FIXED_PREMIUM',
    adjustment_value: '5',
    description: '',
  });

  const [moistForm, setMoistForm] = useState({
    standard_code: 'MOIST-15-18',
    variety_id: '',
    min_moisture_pct: '14.5',
    max_moisture_pct: '18.0',
    rejection_threshold_pct: '22.0',
    adjustment_method: 'PERCENT_DEDUCTION',
    adjustment_value: '2.0',
    effective_from: new Date().toISOString().slice(0, 10),
  });

  const [locForm, setLocForm] = useState({
    rule_code: 'LOC-POL',
    district: 'Polonnaruwa',
    priority_order: '10',
    adjustment_method: 'FIXED_PREMIUM',
    adjustment_value: '2.5',
    effective_from: new Date().toISOString().slice(0, 10),
  });

  const [agrForm, setAgrForm] = useState({
    farmer_id: '',
    variety_id: '',
    negotiated_rate_per_kg: '125',
    max_quantity_kg: '10000',
    override_general_pricing: true,
    effective_from: new Date().toISOString().slice(0, 10),
    effective_to: `${new Date().getFullYear()}-12-31`,
    reason: '',
  });

  const loadAll = useCallback(async () => {
    const [dRes, fRes] = await Promise.all([
      M12PricingEnterpriseAPI.getDashboard().catch(() => ({ data: null })),
      FarmersAPI.listFarmers({ page: 1, limit: 100 }).catch(() => ({ data: { data: [] } })),
    ]);
    setDash(dRes.data);
    setFarmers(Array.isArray(fRes.data?.data) ? fRes.data.data : []);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await M12PricingEnterpriseAPI.simulate({
        variety_id: simForm.variety_id,
        quantity_kg: Number(simForm.quantity_kg),
        grade_code: simForm.grade_code || undefined,
        moisture_pct: simForm.moisture_pct ? Number(simForm.moisture_pct) : undefined,
        district: simForm.district || undefined,
        farmer_id: simForm.farmer_id || undefined,
      });
      setSimResult(res.data);
    } catch (err: any) {
      setSimResult(null);
      onNotify(err.response?.data?.message || 'Simulation failed', 'error');
    }
  };

  const handleCreateGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M12PricingEnterpriseAPI.createGrade({
        ...gradeForm,
        adjustment_value: Number(gradeForm.adjustment_value),
      });
      onNotify('Quality grade created', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to create grade', 'error');
    }
  };

  const handleCreateMoisture = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M12PricingEnterpriseAPI.createMoistureStandard({
        ...moistForm,
        variety_id: moistForm.variety_id || undefined,
        min_moisture_pct: Number(moistForm.min_moisture_pct),
        max_moisture_pct: Number(moistForm.max_moisture_pct),
        rejection_threshold_pct: moistForm.rejection_threshold_pct
          ? Number(moistForm.rejection_threshold_pct)
          : undefined,
        adjustment_value: Number(moistForm.adjustment_value),
      });
      onNotify('Moisture price adjustment standard saved', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Moisture conflict / validation error', 'error');
    }
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M12PricingEnterpriseAPI.createLocationRule({
        ...locForm,
        priority_order: Number(locForm.priority_order),
        adjustment_value: Number(locForm.adjustment_value),
      });
      onNotify('Location pricing rule submitted for approval', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to create location rule', 'error');
    }
  };

  const handleApproveLocation = async (id: string) => {
    try {
      await M12PricingEnterpriseAPI.approveLocationRule(id);
      onNotify('Location rule approved', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Approval blocked', 'error');
    }
  };

  const handleCreateAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M12PricingEnterpriseAPI.createFarmerAgreement({
        ...agrForm,
        negotiated_rate_per_kg: Number(agrForm.negotiated_rate_per_kg),
        max_quantity_kg: Number(agrForm.max_quantity_kg),
      });
      onNotify('Farmer price agreement submitted for SoD approval', 'success');
      setAgrForm((f) => ({ ...f, reason: '' }));
      await loadAll();
      onRefresh();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to create farmer agreement', 'error');
    }
  };

  const handleApproveAgreement = async (id: string) => {
    try {
      await M12PricingEnterpriseAPI.approveFarmerAgreement(id);
      onNotify('Farmer agreement approved', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Approval blocked', 'error');
    }
  };

  const s = dash?.summary || {};

  return (
    <div className="space-y-5 pt-6 border-t border-gray-200">
      <div>
        <h3 className="text-lg font-bold text-gray-900">
          M12 – Enterprise Pricing Rules, Standards, Farmer Agreements &amp; Simulator
        </h3>
        <p className="text-xs text-gray-600">
          Immutable versioned pricing, configurable quality &amp; moisture bands, location priority
          rules, M11 farmer agreements &amp; non-mutating simulator
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Active Varieties</div>
          <div className="text-xl font-bold text-gray-900 mt-1">{s.active_varieties ?? 0}</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Approved Prices</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">
            {s.active_approved_prices ?? 0}
          </div>
          <div className="text-[11px] text-gray-500">Expired: {s.expired_prices ?? 0}</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Pending Approvals</div>
          <div className="text-xl font-bold text-amber-600 mt-1">
            {s.pending_price_approvals ?? 0}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Grades / Moisture
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            {s.quality_grades ?? 0} / {s.moisture_standards ?? 0}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Location / Agreements
          </div>
          <div className="text-xl font-bold text-emerald-800 mt-1">
            {s.location_rules ?? 0} / {s.farmer_agreements ?? 0}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {(
          [
            ['simulator', 'Pricing Simulator'],
            ['grades', 'Quality Grades'],
            ['moisture', 'Moisture Standards'],
            ['location', 'Location Pricing'],
            ['agreements', 'Farmer Agreements'],
            ['history', 'Price History Log'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              tab === k ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* 1. Pricing Simulator */}
      {tab === 'simulator' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form
            onSubmit={handleSimulate}
            className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 text-xs"
          >
            <h4 className="font-bold text-sm text-gray-900">
              Non-Mutating Rule Breakdown Simulator
            </h4>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={simForm.variety_id}
                onChange={(e) => setSimForm({ ...simForm, variety_id: e.target.value })}
                className="border border-gray-300 rounded-lg px-2.5 py-2"
                required
              >
                <option value="">Select variety...</option>
                {varieties.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.variety_code} · {v.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={simForm.quantity_kg}
                onChange={(e) => setSimForm({ ...simForm, quantity_kg: e.target.value })}
                placeholder="Quantity (kg)"
                className="border border-gray-300 rounded-lg px-2.5 py-2"
                required
              />
              <input
                value={simForm.grade_code}
                onChange={(e) => setSimForm({ ...simForm, grade_code: e.target.value })}
                placeholder="Grade Code (optional)"
                className="border border-gray-300 rounded-lg px-2.5 py-2"
              />
              <input
                type="number"
                step="0.1"
                value={simForm.moisture_pct}
                onChange={(e) => setSimForm({ ...simForm, moisture_pct: e.target.value })}
                placeholder="Moisture %"
                className="border border-gray-300 rounded-lg px-2.5 py-2"
              />
              <input
                value={simForm.district}
                onChange={(e) => setSimForm({ ...simForm, district: e.target.value })}
                placeholder="District (optional)"
                className="border border-gray-300 rounded-lg px-2.5 py-2"
              />
              <select
                value={simForm.farmer_id}
                onChange={(e) => setSimForm({ ...simForm, farmer_id: e.target.value })}
                className="border border-gray-300 rounded-lg px-2.5 py-2"
              >
                <option value="">General Purchase (No Farmer)</option>
                {farmers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.farmer_code} · {f.full_name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-4 py-2 rounded-lg"
            >
              Simulate Approved Price
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl p-4 text-xs space-y-2">
            <h4 className="font-bold text-sm text-gray-900">Simulation Result &amp; Rule Trace</h4>
            {!simResult ? (
              <p className="text-gray-500">
                Run simulation to inspect exact base rate, quality/moisture/location adjustments, and
                warnings without mutating live transactions.
              </p>
            ) : (
              <div className="space-y-2">
                <div>
                  Base Rate: <strong>LKR {simResult.base_price_per_kg_lkr}/kg</strong>
                </div>
                {(simResult.adjustments || []).map((a: any, idx: number) => (
                  <div key={idx} className="flex justify-between text-gray-700">
                    <span>
                      {a.rule_type} ({a.rule_code})
                    </span>
                    <span className="font-mono">
                      {a.delta_lkr_per_kg >= 0 ? `+${a.delta_lkr_per_kg}` : a.delta_lkr_per_kg} LKR
                    </span>
                  </div>
                ))}
                <div className="border-t pt-2 flex justify-between text-sm font-bold text-emerald-800">
                  <span>Suggested Final Rate:</span>
                  <span>
                    LKR {simResult.suggested_final_rate_per_kg_lkr}/kg (Est. Total: LKR{' '}
                    {Number(simResult.estimated_total_lkr).toLocaleString()})
                  </span>
                </div>
                {(simResult.warnings || []).map((w: string, idx: number) => (
                  <div key={idx} className="p-2 rounded bg-amber-50 text-amber-800">
                    ⚠️ {w}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Quality Grades */}
      {tab === 'grades' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateGrade}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end text-xs"
          >
            <input
              placeholder="Code (GRADE-A)"
              value={gradeForm.grade_code}
              onChange={(e) => setGradeForm({ ...gradeForm, grade_code: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              placeholder="Grade Name"
              value={gradeForm.grade_name}
              onChange={(e) => setGradeForm({ ...gradeForm, grade_name: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <select
              value={gradeForm.adjustment_method}
              onChange={(e) => setGradeForm({ ...gradeForm, adjustment_method: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            >
              {['NONE', 'FIXED_PREMIUM', 'FIXED_DEDUCTION', 'PERCENT_PREMIUM', 'PERCENT_DEDUCTION'].map(
                (m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ),
              )}
            </select>
            <input
              type="number"
              step="0.01"
              value={gradeForm.adjustment_value}
              onChange={(e) => setGradeForm({ ...gradeForm, adjustment_value: e.target.value })}
              placeholder="Adjustment Value"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Add Grade
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Code</th>
                  <th className="px-3 py-2 text-left">Name</th>
                  <th className="px-3 py-2 text-left">Adjustment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.grades || []).map((g: any) => (
                  <tr key={g.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{g.grade_code}</td>
                    <td className="px-3 py-2">{g.grade_name}</td>
                    <td className="px-3 py-2">
                      {g.adjustment_method} ({g.adjustment_value})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Moisture Standards */}
      {tab === 'moisture' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateMoisture}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end text-xs"
          >
            <input
              placeholder="Code"
              value={moistForm.standard_code}
              onChange={(e) => setMoistForm({ ...moistForm, standard_code: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              type="number"
              step="0.1"
              value={moistForm.min_moisture_pct}
              onChange={(e) => setMoistForm({ ...moistForm, min_moisture_pct: e.target.value })}
              placeholder="Min %"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              type="number"
              step="0.1"
              value={moistForm.max_moisture_pct}
              onChange={(e) => setMoistForm({ ...moistForm, max_moisture_pct: e.target.value })}
              placeholder="Max %"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <select
              value={moistForm.adjustment_method}
              onChange={(e) => setMoistForm({ ...moistForm, adjustment_method: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            >
              {['NONE', 'FIXED_PREMIUM', 'FIXED_DEDUCTION', 'PERCENT_PREMIUM', 'PERCENT_DEDUCTION'].map(
                (m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ),
              )}
            </select>
            <input
              type="number"
              step="0.01"
              value={moistForm.adjustment_value}
              onChange={(e) => setMoistForm({ ...moistForm, adjustment_value: e.target.value })}
              placeholder="Value"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Add Moisture Rule
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Code</th>
                  <th className="px-3 py-2 text-left">Range (%)</th>
                  <th className="px-3 py-2 text-left">Adjustment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.moisture_standards || []).map((m: any) => (
                  <tr key={m.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{m.standard_code}</td>
                    <td className="px-3 py-2">
                      {m.min_moisture_pct}% – {m.max_moisture_pct}%
                    </td>
                    <td className="px-3 py-2">
                      {m.adjustment_method} ({m.adjustment_value})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Location Pricing */}
      {tab === 'location' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateLocation}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end text-xs"
          >
            <input
              placeholder="Rule Code"
              value={locForm.rule_code}
              onChange={(e) => setLocForm({ ...locForm, rule_code: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              placeholder="District"
              value={locForm.district}
              onChange={(e) => setLocForm({ ...locForm, district: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              type="number"
              value={locForm.priority_order}
              onChange={(e) => setLocForm({ ...locForm, priority_order: e.target.value })}
              placeholder="Priority (1=highest)"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            />
            <select
              value={locForm.adjustment_method}
              onChange={(e) => setLocForm({ ...locForm, adjustment_method: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            >
              {['FIXED_PREMIUM', 'FIXED_DEDUCTION', 'PERCENT_PREMIUM', 'PERCENT_DEDUCTION'].map(
                (m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ),
              )}
            </select>
            <input
              type="number"
              step="0.01"
              value={locForm.adjustment_value}
              onChange={(e) => setLocForm({ ...locForm, adjustment_value: e.target.value })}
              placeholder="Amount / %"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Submit Location Rule
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Code</th>
                  <th className="px-3 py-2 text-left">District</th>
                  <th className="px-3 py-2 text-left">Priority / Adj</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.location_rules || []).map((l: any) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{l.rule_code}</td>
                    <td className="px-3 py-2">{l.district}</td>
                    <td className="px-3 py-2">
                      P{l.priority_order} · {l.adjustment_method} ({l.adjustment_value})
                    </td>
                    <td className="px-3 py-2">{l.approval_status}</td>
                    <td className="px-3 py-2 text-right">
                      {l.approval_status === 'PENDING_APPROVAL' && l.submitted_by !== currentUserId ? (
                        <button
                          onClick={() => void handleApproveLocation(l.id)}
                          className="px-2 py-1 bg-emerald-600 text-white rounded"
                        >
                          Approve
                        </button>
                      ) : l.approval_status === 'PENDING_APPROVAL' ? (
                        <span className="text-amber-700">SoD locked</span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Farmer Agreements */}
      {tab === 'agreements' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateAgreement}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end text-xs"
          >
            <select
              value={agrForm.farmer_id}
              onChange={(e) => setAgrForm({ ...agrForm, farmer_id: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            >
              <option value="">Select farmer...</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.farmer_code} · {f.full_name}
                </option>
              ))}
            </select>
            <select
              value={agrForm.variety_id}
              onChange={(e) => setAgrForm({ ...agrForm, variety_id: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            >
              <option value="">Select variety...</option>
              {varieties.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              value={agrForm.negotiated_rate_per_kg}
              onChange={(e) => setAgrForm({ ...agrForm, negotiated_rate_per_kg: e.target.value })}
              placeholder="Rate (LKR/kg)"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              type="number"
              value={agrForm.max_quantity_kg}
              onChange={(e) => setAgrForm({ ...agrForm, max_quantity_kg: e.target.value })}
              placeholder="Max Qty (kg)"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              value={agrForm.reason}
              onChange={(e) => setAgrForm({ ...agrForm, reason: e.target.value })}
              placeholder="Negotiation reason"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Request Agreement
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Code</th>
                  <th className="px-3 py-2 text-right">Rate (LKR/kg)</th>
                  <th className="px-3 py-2 text-right">Max Qty</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.farmer_agreements || []).map((a: any) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{a.agreement_code}</td>
                    <td className="px-3 py-2 text-right font-semibold">
                      LKR {Number(a.negotiated_rate_per_kg).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {Number(a.max_quantity_kg).toLocaleString()} kg
                    </td>
                    <td className="px-3 py-2">{a.status}</td>
                    <td className="px-3 py-2 text-right">
                      {a.status === 'PENDING_APPROVAL' && a.requested_by !== currentUserId ? (
                        <button
                          onClick={() => void handleApproveAgreement(a.id)}
                          className="px-2 py-1 bg-emerald-600 text-white rounded"
                        >
                          Approve
                        </button>
                      ) : a.status === 'PENDING_APPROVAL' ? (
                        <span className="text-amber-700">SoD locked</span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Immutable Price History Log */}
      {tab === 'history' && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left">Timestamp</th>
                <th className="px-3 py-2 text-left">Action</th>
                <th className="px-3 py-2 text-left">Target</th>
                <th className="px-3 py-2 text-left">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(dash?.history || []).map((h: any) => (
                <tr key={h.id}>
                  <td className="px-3 py-2 whitespace-nowrap text-gray-600">
                    {new Date(h.created_at).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 font-semibold text-emerald-800">{h.action}</td>
                  <td className="px-3 py-2 font-mono">{h.target_type}</td>
                  <td className="px-3 py-2 text-gray-600">{h.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
