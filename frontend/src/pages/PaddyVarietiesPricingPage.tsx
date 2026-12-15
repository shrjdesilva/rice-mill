import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Toast, useToast } from '../components/Toast';
import { PaddyPricingAPI } from '../services/endpoints';
import { useAuthStore } from '../hooks/useAuthStore';
import { VarietyPricingEnterpriseHub } from '../components/VarietyPricingEnterpriseHub';

interface VarietyRow {
  id: string;
  variety_code: string;
  name: string;
  category: string;
  default_recovery_benchmark_percent: string;
  standard_moisture_percent: string;
  max_moisture_percent: string;
  status: string;
}

interface PriceRuleRow {
  id: string;
  variety_id: string;
  variety?: { name: string; variety_code: string };
  quality_grade: string;
  season: string;
  location_district?: string | null;
  base_price_per_kg_lkr: string;
  standard_moisture_percent: string;
  max_moisture_percent: string;
  moisture_deduction_percent_per_point: string;
  effective_from: string;
  effective_to?: string | null;
  approval_status: string;
  submitted_by?: string | null;
}

export default function PaddyVarietiesPricingPage() {
  const { user, hasPermission } = useAuthStore();
  const { toasts, addToast, removeToast } = useToast();

  const canCreate = hasPermission('procurement', 'create');
  const canApprove = hasPermission('procurement', 'approve');

  const [tab, setTab] = useState<'varieties' | 'rules' | 'calculator'>('varieties');
  const [varieties, setVarieties] = useState<VarietyRow[]>([]);
  const [rules, setRules] = useState<PriceRuleRow[]>([]);
  const [loading, setLoading] = useState(false);

  const [varietyForm, setVarietyForm] = useState({
    variety_code: '',
    name: '',
    category: 'NADU',
    default_recovery_benchmark_percent: '60',
    standard_moisture_percent: '14',
    max_moisture_percent: '22',
  });

  const [ruleForm, setRuleForm] = useState({
    variety_id: '',
    quality_grade: 'STANDARD',
    season: 'ALL',
    location_district: '',
    base_price_per_kg_lkr: '',
    moisture_deduction_percent_per_point: '1.5',
    effective_from: new Date().toISOString().slice(0, 10),
  });

  const [calcForm, setCalcForm] = useState({
    variety_id: '',
    quality_grade: 'STANDARD',
    season: 'ALL',
    location_district: '',
    net_weight_kg: '1000',
    moisture_percent: '16',
    foreign_matter_percent: '0.5',
  });
  const [calcResult, setCalcResult] = useState<any>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [varRes, rulesRes] = await Promise.all([
        PaddyPricingAPI.listVarieties(),
        PaddyPricingAPI.listPriceRules(),
      ]);
      setVarieties(Array.isArray(varRes.data) ? varRes.data : []);
      setRules(Array.isArray(rulesRes.data) ? rulesRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load paddy varieties & pricing', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSeedVarieties = async () => {
    try {
      const res = await PaddyPricingAPI.seedDefaultVarieties();
      addToast(`Seeded ${res.data?.created ?? 0} Sri Lankan paddy varieties`, 'success');
      await loadData();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to seed varieties', 'error');
    }
  };

  const handleCreateVariety = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await PaddyPricingAPI.createVariety({
        variety_code: varietyForm.variety_code.trim(),
        name: varietyForm.name.trim(),
        category: varietyForm.category,
        default_recovery_benchmark_percent: Number(varietyForm.default_recovery_benchmark_percent),
        standard_moisture_percent: Number(varietyForm.standard_moisture_percent),
        max_moisture_percent: Number(varietyForm.max_moisture_percent),
      });
      addToast('Paddy variety registered', 'success');
      setVarietyForm({
        variety_code: '',
        name: '',
        category: 'NADU',
        default_recovery_benchmark_percent: '60',
        standard_moisture_percent: '14',
        max_moisture_percent: '22',
      });
      await loadData();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to create variety', 'error');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await PaddyPricingAPI.createPriceRule({
        variety_id: ruleForm.variety_id,
        quality_grade: ruleForm.quality_grade,
        season: ruleForm.season,
        location_district: ruleForm.location_district.trim() || undefined,
        base_price_per_kg_lkr: Number(ruleForm.base_price_per_kg_lkr),
        moisture_deduction_percent_per_point: Number(
          ruleForm.moisture_deduction_percent_per_point,
        ),
        effective_from: ruleForm.effective_from,
      });
      addToast('Price rule submitted for approval', 'success');
      setRuleForm((p) => ({ ...p, base_price_per_kg_lkr: '' }));
      await loadData();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to submit price rule', 'error');
    }
  };

  const handleReviewRule = async (id: string, action: 'approve' | 'reject') => {
    const notes = window.prompt(
      action === 'approve' ? 'Enter approval notes:' : 'Enter rejection notes:',
    );
    if (!notes || !notes.trim()) return;
    try {
      if (action === 'approve') {
        await PaddyPricingAPI.approvePriceRule(id, notes.trim());
        addToast('Price rule approved (prior overlapping rule superseded)', 'success');
      } else {
        await PaddyPricingAPI.rejectPriceRule(id, notes.trim());
        addToast('Price rule rejected', 'success');
      }
      await loadData();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to review price rule', 'error');
    }
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await PaddyPricingAPI.calculatePrice({
        variety_id: calcForm.variety_id,
        quality_grade: calcForm.quality_grade,
        season: calcForm.season,
        location_district: calcForm.location_district.trim() || undefined,
        net_weight_kg: Number(calcForm.net_weight_kg),
        moisture_percent: Number(calcForm.moisture_percent),
        foreign_matter_percent: Number(calcForm.foreign_matter_percent || 0),
      });
      setCalcResult(res.data);
    } catch (err: any) {
      setCalcResult(null);
      addToast(err.response?.data?.message || 'Price calculation failed', 'error');
    }
  };

  return (
    <MainLayout title="Paddy Varieties & Pricing">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Paddy Varieties & Purchase Pricing (M12)
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Configurable varieties, effective-dated price rules with historical immutability, and moisture deduction calculator
            </p>
          </div>
          <div className="flex gap-2">
            {(['varieties', 'rules', 'calculator'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${
                  tab === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {t === 'rules' ? `Price Rules (${rules.length})` : t}
              </button>
            ))}
          </div>
        </div>

        {tab === 'varieties' && (
          <div className="space-y-4">
            {canCreate && (
              <div className="bg-white rounded-lg shadow p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">Register Paddy Variety</h3>
                  <button
                    onClick={() => void handleSeedVarieties()}
                    className="px-3 py-1.5 bg-emerald-600 text-white rounded text-xs font-medium hover:bg-emerald-700"
                  >
                    Seed Sri Lankan Varieties
                  </button>
                </div>
                <form
                  onSubmit={handleCreateVariety}
                  className="grid grid-cols-1 md:grid-cols-6 gap-2"
                >
                  <input
                    type="text"
                    required
                    value={varietyForm.variety_code}
                    onChange={(e) =>
                      setVarietyForm((p) => ({ ...p, variety_code: e.target.value }))
                    }
                    placeholder="Code (e.g. BG-352)"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={varietyForm.name}
                    onChange={(e) => setVarietyForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Variety Name *"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <select
                    value={varietyForm.category}
                    onChange={(e) => setVarietyForm((p) => ({ ...p, category: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  >
                    <option value="NADU">Nadu</option>
                    <option value="SAMBA">Samba</option>
                    <option value="KEERI_SAMBA">Keeri Samba</option>
                    <option value="RED_RAW">Red Raw</option>
                    <option value="WHITE_RAW">White Raw</option>
                    <option value="SPECIALTY">Specialty</option>
                  </select>
                  <input
                    type="number"
                    step="0.5"
                    value={varietyForm.default_recovery_benchmark_percent}
                    onChange={(e) =>
                      setVarietyForm((p) => ({
                        ...p,
                        default_recovery_benchmark_percent: e.target.value,
                      }))
                    }
                    placeholder="Recovery %"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={varietyForm.standard_moisture_percent}
                    onChange={(e) =>
                      setVarietyForm((p) => ({ ...p, standard_moisture_percent: e.target.value }))
                    }
                    placeholder="Std Moisture %"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
                  >
                    + Add Variety
                  </button>
                </form>
              </div>
            )}

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Code</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Category</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">
                      Recovery Benchmark
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">
                      Std / Max Moisture
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                        Loading...
                      </td>
                    </tr>
                  ) : varieties.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                        No varieties configured yet.
                      </td>
                    </tr>
                  ) : (
                    varieties.map((v) => (
                      <tr key={v.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                          {v.variety_code}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900">{v.name}</td>
                        <td className="px-4 py-3 text-gray-600">{v.category}</td>
                        <td className="px-4 py-3 text-right text-gray-700">
                          {v.default_recovery_benchmark_percent}%
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700">
                          {v.standard_moisture_percent}% / {v.max_moisture_percent}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'rules' && (
          <div className="space-y-4">
            {canCreate && (
              <form
                onSubmit={handleCreateRule}
                className="bg-white rounded-lg shadow p-5 space-y-3"
              >
                <h3 className="font-semibold text-gray-900">Submit New Purchase Price Rule</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <select
                    required
                    value={ruleForm.variety_id}
                    onChange={(e) => setRuleForm((p) => ({ ...p, variety_id: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  >
                    <option value="">Select Variety *</option>
                    {varieties.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.variety_code} – {v.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={ruleForm.quality_grade}
                    onChange={(e) => setRuleForm((p) => ({ ...p, quality_grade: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  >
                    <option value="STANDARD">STANDARD</option>
                    <option value="GRADE_A">GRADE_A</option>
                    <option value="GRADE_B">GRADE_B</option>
                    <option value="GRADE_C">GRADE_C</option>
                  </select>
                  <select
                    value={ruleForm.season}
                    onChange={(e) => setRuleForm((p) => ({ ...p, season: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  >
                    <option value="ALL">ALL SEASONS</option>
                    <option value="MAHA">MAHA</option>
                    <option value="YALA">YALA</option>
                  </select>
                  <input
                    type="text"
                    value={ruleForm.location_district}
                    onChange={(e) =>
                      setRuleForm((p) => ({ ...p, location_district: e.target.value }))
                    }
                    placeholder="District (blank = all)"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={ruleForm.base_price_per_kg_lkr}
                    onChange={(e) =>
                      setRuleForm((p) => ({ ...p, base_price_per_kg_lkr: e.target.value }))
                    }
                    placeholder="Base Price (LKR/kg) *"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={ruleForm.moisture_deduction_percent_per_point}
                    onChange={(e) =>
                      setRuleForm((p) => ({
                        ...p,
                        moisture_deduction_percent_per_point: e.target.value,
                      }))
                    }
                    placeholder="Moisture Ded %/pt"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="date"
                    required
                    value={ruleForm.effective_from}
                    onChange={(e) =>
                      setRuleForm((p) => ({ ...p, effective_from: e.target.value }))
                    }
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
                  >
                    Submit for Approval
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Variety</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">
                      Grade / Season / District
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">
                      Base Rate (LKR/kg)
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Effective</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rules.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                        No price rules submitted yet.
                      </td>
                    </tr>
                  ) : (
                    rules.map((r) => {
                      const isSelf = r.submitted_by === user?.id;
                      return (
                        <tr key={r.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {r.variety?.name || r.variety_id}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {r.quality_grade} · {r.season} · {r.location_district || 'All Districts'}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-900">
                            LKR {Number(r.base_price_per_kg_lkr).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {r.effective_from}
                            {r.effective_to ? ` → ${r.effective_to}` : ''}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                              {r.approval_status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {r.approval_status === 'PENDING_APPROVAL' && canApprove && !isSelf ? (
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => void handleReviewRule(r.id, 'approve')}
                                  className="px-2.5 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => void handleReviewRule(r.id, 'reject')}
                                  className="px-2.5 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : r.approval_status === 'PENDING_APPROVAL' && isSelf ? (
                              <span className="text-xs text-amber-700">Self-approval blocked</span>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'calculator' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleCalculate}
              className="bg-white rounded-lg shadow p-5 space-y-3"
            >
              <h3 className="font-semibold text-gray-900">Purchase Price & Deduction Calculator</h3>
              <select
                required
                value={calcForm.variety_id}
                onChange={(e) => setCalcForm((p) => ({ ...p, variety_id: e.target.value }))}
                className="w-full px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Variety *</option>
                {varieties.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.variety_code} – {v.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.01"
                  required
                  value={calcForm.net_weight_kg}
                  onChange={(e) => setCalcForm((p) => ({ ...p, net_weight_kg: e.target.value }))}
                  placeholder="Net Weight (kg)"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  step="0.1"
                  required
                  value={calcForm.moisture_percent}
                  onChange={(e) =>
                    setCalcForm((p) => ({ ...p, moisture_percent: e.target.value }))
                  }
                  placeholder="Moisture (%)"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  step="0.1"
                  value={calcForm.foreign_matter_percent}
                  onChange={(e) =>
                    setCalcForm((p) => ({ ...p, foreign_matter_percent: e.target.value }))
                  }
                  placeholder="Foreign Matter (%)"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="text"
                  value={calcForm.location_district}
                  onChange={(e) =>
                    setCalcForm((p) => ({ ...p, location_district: e.target.value }))
                  }
                  placeholder="District (optional)"
                  className="px-3 py-2 border rounded text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
              >
                Calculate Net Payable
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-5">
              <h3 className="font-semibold text-gray-900 mb-3">Calculation Breakdown</h3>
              {!calcResult ? (
                <p className="text-sm text-gray-500">
                  Select an approved variety and enter weight/moisture to compute payable amount.
                </p>
              ) : (
                <dl className="space-y-2 text-sm">
                  {calcResult.exceeds_max_moisture && (
                    <div className="p-2 bg-red-50 border border-red-200 text-red-700 rounded text-xs font-medium">
                      ⚠️ Moisture ({calcResult.input_moisture_percent}%) exceeds max allowable (
                      {calcResult.max_moisture_percent}%)!
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Applied Rate:</dt>
                    <dd className="font-semibold">LKR {calcResult.applied_rate_per_kg_lkr}/kg</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Total Deductions:</dt>
                    <dd className="font-semibold text-amber-700">
                      {calcResult.total_deduction_percent}% ({calcResult.deduction_weight_kg} kg)
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Payable Weight:</dt>
                    <dd className="font-semibold">{calcResult.payable_weight_kg} kg</dd>
                  </div>
                  <div className="flex justify-between border-t pt-2 text-base">
                    <dt className="font-bold text-gray-900">Net Payable (LKR):</dt>
                    <dd className="font-bold text-emerald-700">
                      LKR {Number(calcResult.net_payable_lkr).toLocaleString()}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          </div>
        )}

        <VarietyPricingEnterpriseHub
          varieties={varieties}
          currentUserId={user?.id}
          onNotify={(msg, type) => addToast(msg, type)}
          onRefresh={() => void loadData()}
        />
      </div>

      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </MainLayout>
  );
}
