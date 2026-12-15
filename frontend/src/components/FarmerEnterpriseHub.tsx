import { useCallback, useEffect, useState } from 'react';
import { M11FarmerEnterpriseAPI } from '../services/endpoints';

interface Props {
  farmers: Array<{ id: string; farmer_code: string; full_name: string; farms?: any[] }>;
  onNotify: (msg: string, type: 'success' | 'error') => void;
  onRefreshFarmers: () => void;
}

export function FarmerEnterpriseHub({ farmers, onNotify, onRefreshFarmers }: Props) {
  const [tab, setTab] = useState<'forecast' | 'seasons' | 'agreements' | 'verification' | 'ledger'>(
    'forecast',
  );
  const [dash, setDash] = useState<any>(null);
  const [selectedFarmerId, setSelectedFarmerId] = useState('');
  const [ledger, setLedger] = useState<any>(null);

  const [cultForm, setCultForm] = useState({
    farmer_id: '',
    farm_id: '',
    season_id: '',
    paddy_variety: 'Nadu',
    cultivated_extent: '2.5',
    expected_quantity_kg: '5000',
    expected_harvest_date: '',
  });

  const [agrForm, setAgrForm] = useState({
    farmer_id: '',
    agreement_type: 'PADDY_PURCHASE_SUPPLY',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    terms_summary: '',
  });

  const loadAll = useCallback(async () => {
    const res = await M11FarmerEnterpriseAPI.getDashboard().catch(() => ({ data: null }));
    setDash(res.data);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSeedSeasons = async () => {
    try {
      const res = await M11FarmerEnterpriseAPI.seedSeasons();
      onNotify(`Seeded ${res.data?.created ?? 0} Yala/Maha seasons`, 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to seed seasons', 'error');
    }
  };

  const handleCreateCultivation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M11FarmerEnterpriseAPI.createCultivation({
        ...cultForm,
        cultivated_extent: Number(cultForm.cultivated_extent),
        expected_quantity_kg: Number(cultForm.expected_quantity_kg),
        expected_harvest_date: cultForm.expected_harvest_date || undefined,
      });
      onNotify('Cultivation & harvest forecast recorded (planning only)', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to record cultivation', 'error');
    }
  };

  const handleRecordActual = async (id: string) => {
    const val = window.prompt('Enter actual harvested quantity (kg):');
    if (!val || Number.isNaN(Number(val))) return;
    try {
      await M11FarmerEnterpriseAPI.recordActualHarvest(id, { actual_harvest_kg: Number(val) });
      onNotify('Actual harvest recorded', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to record harvest', 'error');
    }
  };

  const handleCreateAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M11FarmerEnterpriseAPI.createAgreement(agrForm);
      onNotify('Farmer agreement created', 'success');
      setAgrForm((f) => ({ ...f, terms_summary: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to create agreement', 'error');
    }
  };

  const handleVerifyFarmer = async (farmerId: string, action: string) => {
    const reason =
      action === 'REJECT' || action === 'RETURN_FOR_CORRECTION'
        ? window.prompt(`Enter mandatory reason for ${action}:`) || ''
        : window.prompt(`Optional notes for ${action}:`) || '';
    if ((action === 'REJECT' || action === 'RETURN_FOR_CORRECTION') && !reason.trim()) return;
    try {
      await M11FarmerEnterpriseAPI.decideVerification(farmerId, { action, reason: reason.trim() || undefined });
      onNotify(`Farmer verification ${action} recorded`, 'success');
      await loadAll();
      onRefreshFarmers();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Verification action blocked', 'error');
    }
  };

  const handleLoadLedger = async (farmerId: string) => {
    setSelectedFarmerId(farmerId);
    if (!farmerId) {
      setLedger(null);
      return;
    }
    try {
      const res = await M11FarmerEnterpriseAPI.getReadOnlyLedger(farmerId);
      setLedger(res.data);
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to load read-only ledger', 'error');
    }
  };

  const s = dash?.summary || {};
  const selectedFarmerObj = farmers.find((f) => f.id === cultForm.farmer_id);

  return (
    <div className="space-y-5 pt-4 border-t border-gray-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            M11 – Cultivation, Harvest Forecast, Agreements &amp; Verification Hub
          </h3>
          <p className="text-xs text-gray-600">
            Yala/Maha seasonal tracking, planning-only forecasts, SoD verification &amp; read-only
            M13/M16 farmer ledger summaries
          </p>
        </div>
        <button
          onClick={() => void handleSeedSeasons()}
          className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
        >
          Seed Yala &amp; Maha Seasons
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Registered / Active</div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            {s.total_farmers ?? 0} / {s.active_farmers ?? 0}
          </div>
          <div className="text-[11px] text-amber-700">
            Pending verify: {s.pending_verification ?? 0}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Registered Farms</div>
          <div className="text-xl font-bold text-emerald-800 mt-1">{s.total_farms ?? 0}</div>
          <div className="text-[11px] text-gray-500">
            Leased/Shared: {s.leased_or_shared_farms ?? 0}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Cultivated Extent</div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            {Number(s.total_cultivated_extent ?? 0).toLocaleString()} ac
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Forecast (Planning Only)
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-1">
            {Number(s.total_forecast_kg ?? 0).toLocaleString()} kg
          </div>
          <div className="text-[11px] text-gray-500">
            Actual: {Number(s.total_actual_harvest_kg ?? 0).toLocaleString()} kg
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Agreements / Pending Docs
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            {s.active_agreements ?? 0} / {s.pending_documents ?? 0}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {(
          [
            ['forecast', 'Cultivation & Forecast'],
            ['seasons', 'Yala / Maha Seasons'],
            ['agreements', 'Agreements & Docs'],
            ['verification', 'Verification Inbox (SoD)'],
            ['ledger', 'Read-Only Ledger (M13/M16)'],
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

      {/* 1. Cultivation & Forecast */}
      {tab === 'forecast' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateCultivation}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Farmer</label>
              <select
                value={cultForm.farmer_id}
                onChange={(e) => setCultForm({ ...cultForm, farmer_id: e.target.value, farm_id: '' })}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                required
              >
                <option value="">Select farmer...</option>
                {farmers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.farmer_code} · {f.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Farm</label>
              <select
                value={cultForm.farm_id}
                onChange={(e) => setCultForm({ ...cultForm, farm_id: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                required
              >
                <option value="">Select farm...</option>
                {(selectedFarmerObj?.farms || []).map((fm: any) => (
                  <option key={fm.id} value={fm.id}>
                    {fm.farm_code} · {fm.farm_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Season</label>
              <select
                value={cultForm.season_id}
                onChange={(e) => setCultForm({ ...cultForm, season_id: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                required
              >
                <option value="">Select season...</option>
                {(dash?.seasons || []).map((sn: any) => (
                  <option key={sn.id} value={sn.id}>
                    {sn.season_code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Variety</label>
              <input
                value={cultForm.paddy_variety}
                onChange={(e) => setCultForm({ ...cultForm, paddy_variety: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                Forecast Qty (kg)
              </label>
              <input
                type="number"
                value={cultForm.expected_quantity_kg}
                onChange={(e) => setCultForm({ ...cultForm, expected_quantity_kg: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
            >
              + Add Forecast
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Code</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Variety</th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">Extent</th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">Forecast (kg)</th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">Actual (kg)</th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.cultivations || []).map((c: any) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{c.cultivation_code}</td>
                    <td className="px-3 py-2">{c.paddy_variety}</td>
                    <td className="px-3 py-2 text-right">
                      {c.cultivated_extent} {c.extent_unit}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                      {Number(c.expected_quantity_kg).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {c.actual_harvest_kg !== null
                        ? Number(c.actual_harvest_kg).toLocaleString()
                        : '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={() => void handleRecordActual(c.id)}
                        className="text-emerald-700 font-semibold hover:underline"
                      >
                        Record Actual
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Seasons */}
      {tab === 'seasons' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(dash?.seasons || []).map((sn: any) => (
            <div key={sn.id} className="bg-white border border-gray-200 rounded-xl p-4 text-xs">
              <div className="font-mono font-bold text-emerald-800">{sn.season_code}</div>
              <div className="font-bold text-sm text-gray-900 mt-1">{sn.name}</div>
              <div className="text-gray-600 mt-1">
                {sn.start_date} → {sn.end_date} ({sn.season_type})
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Agreements */}
      {tab === 'agreements' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateAgreement}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Farmer</label>
              <select
                value={agrForm.farmer_id}
                onChange={(e) => setAgrForm({ ...agrForm, farmer_id: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                required
              >
                <option value="">Select farmer...</option>
                {farmers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.farmer_code} · {f.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Type</label>
              <select
                value={agrForm.agreement_type}
                onChange={(e) => setAgrForm({ ...agrForm, agreement_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
              >
                <option value="PADDY_PURCHASE_SUPPLY">Company Paddy Purchase Supply</option>
                <option value="CUSTOMER_OWNED_MILLING_SERVICE">
                  Customer-Owned Milling Service
                </option>
                <option value="CULTIVATION_ADVANCE">Cultivation Advance Agreement</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                Terms Summary
              </label>
              <input
                placeholder="Ownership & settlement terms"
                value={agrForm.terms_summary}
                onChange={(e) => setAgrForm({ ...agrForm, terms_summary: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
            >
              + Agreement
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Code</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Type</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Period</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Terms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.agreements || []).map((a: any) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{a.agreement_code}</td>
                    <td className="px-3 py-2">{a.agreement_type}</td>
                    <td className="px-3 py-2">
                      {a.start_date} → {a.end_date}
                    </td>
                    <td className="px-3 py-2 text-gray-600">{a.terms_summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Verification Inbox (SoD) */}
      {tab === 'verification' && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-gray-700">Farmer</th>
                <th className="px-3 py-2 text-right font-semibold text-gray-700">Actions (SoD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {farmers.map((f) => (
                <tr key={f.id}>
                  <td className="px-3 py-2 font-semibold">
                    {f.farmer_code} · {f.full_name}
                  </td>
                  <td className="px-3 py-2 text-right space-x-1">
                    <button
                      onClick={() => void handleVerifyFarmer(f.id, 'APPROVE')}
                      className="px-2 py-1 bg-emerald-600 text-white rounded"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => void handleVerifyFarmer(f.id, 'RETURN_FOR_CORRECTION')}
                      className="px-2 py-1 bg-amber-600 text-white rounded"
                    >
                      Return
                    </button>
                    <button
                      onClick={() => void handleVerifyFarmer(f.id, 'REJECT')}
                      className="px-2 py-1 bg-red-600 text-white rounded"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. Read-Only Farmer Financial & Procurement Ledger Summary */}
      {tab === 'ledger' && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-gray-700">Select Farmer:</label>
            <select
              value={selectedFarmerId}
              onChange={(e) => void handleLoadLedger(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs"
            >
              <option value="">Choose farmer...</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.farmer_code} · {f.full_name}
                </option>
              ))}
            </select>
          </div>
          {ledger && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="border rounded-lg p-3">
                <div className="text-gray-500">Total Purchased (M13)</div>
                <div className="text-base font-bold text-gray-900 mt-1">
                  {Number(ledger.total_purchased_kg).toLocaleString()} kg ({ledger.total_purchases}{' '}
                  grns)
                </div>
              </div>
              <div className="border rounded-lg p-3">
                <div className="text-gray-500">Purchase Value (M13)</div>
                <div className="text-base font-bold text-emerald-800 mt-1">
                  LKR {Number(ledger.total_purchase_value_lkr).toLocaleString()}
                </div>
              </div>
              <div className="border rounded-lg p-3">
                <div className="text-gray-500">Paid to Farmer (M16)</div>
                <div className="text-base font-bold text-blue-800 mt-1">
                  LKR {Number(ledger.total_paid_lkr).toLocaleString()}
                </div>
              </div>
              <div className="border rounded-lg p-3">
                <div className="text-gray-500">Outstanding Payable (Read-Only)</div>
                <div className="text-base font-bold text-amber-700 mt-1">
                  LKR {Number(ledger.outstanding_payable_lkr).toLocaleString()}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
