import { useCallback, useEffect, useState } from 'react';
import { M13ProcurementEnterpriseAPI } from '../services/endpoints';

interface Props {
  mills: Array<{ id: string; name: string }>;
  farmers: Array<{ id: string; farmer_code: string; full_name: string }>;
  varieties: Array<{ id: string; variety_code: string; name: string }>;
  purchases: any[];
  currentUserId?: string;
  onNotify: (msg: string, type: 'success' | 'error') => void;
  onRefresh: () => void;
}

export function ProcurementEnterpriseHub({
  mills,
  farmers,
  varieties,
  purchases,
  currentUserId,
  onNotify,
  onRefresh,
}: Props) {
  const [tab, setTab] = useState<'discrepancies' | 'advances' | 'customer_service' | 'schedules'>(
    'discrepancies',
  );
  const [dash, setDash] = useState<any>(null);

  const [advForm, setAdvForm] = useState({
    farmer_id: '',
    mill_id: '',
    requested_amount_lkr: '25000',
    agreement_ref: '',
    reason: '',
  });

  const [custForm, setCustForm] = useState({
    mill_id: mills[0]?.id || '',
    customer_name: '',
    customer_phone: '',
    contract_ref: '',
    variety_id: '',
    vehicle_number: '',
    gross_weight_kg: '5200',
    tare_weight_kg: '2200',
    accepted_qty_kg: '2950',
    moisture_percent: '14.5',
    whole_rice_owner: 'CUSTOMER',
    broken_rice_owner: 'CUSTOMER',
    bran_owner: 'MILL',
    husk_owner: 'MILL',
    milling_fee_lkr: '15000',
  });

  const loadAll = useCallback(async () => {
    const res = await M13ProcurementEnterpriseAPI.getDashboard().catch(() => ({ data: null }));
    setDash(res.data);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRequestAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M13ProcurementEnterpriseAPI.requestAdvance({
        ...advForm,
        mill_id: advForm.mill_id || undefined,
        requested_amount_lkr: Number(advForm.requested_amount_lkr),
      });
      onNotify('Farmer advance submitted for SoD approval (M07/M16)', 'success');
      setAdvForm((f) => ({ ...f, reason: '', agreement_ref: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to request advance', 'error');
    }
  };

  const handleApproveAdvance = async (id: string) => {
    try {
      await M13ProcurementEnterpriseAPI.approveAdvance(id);
      onNotify('Farmer advance approved and queued for M16 payment reference', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Advance approval blocked', 'error');
    }
  };

  const handleDecideDiscrepancy = async (
    id: string,
    decision: 'APPROVE_HOLD_RELEASED' | 'REJECT',
  ) => {
    const notes = window.prompt(`Enter mandatory management decision notes for ${decision}:`);
    if (!notes?.trim()) return;
    try {
      await M13ProcurementEnterpriseAPI.decideDiscrepancy(id, {
        decision,
        decision_notes: notes.trim(),
      });
      onNotify(`Weight discrepancy ${decision}`, 'success');
      await loadAll();
      onRefresh();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Discrepancy review blocked', 'error');
    }
  };

  const handleCustomerReceiving = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await M13ProcurementEnterpriseAPI.receiveCustomerMilling({
        ...custForm,
        mill_id: custForm.mill_id || mills[0]?.id,
        gross_weight_kg: Number(custForm.gross_weight_kg),
        tare_weight_kg: Number(custForm.tare_weight_kg),
        accepted_qty_kg: Number(custForm.accepted_qty_kg),
        moisture_percent: Number(custForm.moisture_percent),
        milling_fee_lkr: Number(custForm.milling_fee_lkr),
      });
      onNotify(
        `Customer-owned job ${res.data?.receiving?.service_job_no} & separate CUSTOMER_OWNED lot created`,
        'success',
      );
      setCustForm((f) => ({ ...f, customer_name: '', customer_phone: '', contract_ref: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Customer service receiving failed', 'error');
    }
  };

  const s = dash?.summary || {};

  return (
    <div className="space-y-5 pt-6 border-t border-gray-200">
      <div>
        <h3 className="text-lg font-bold text-gray-900">
          M13 – Approved Business Rules: Mill Weighbridge Final Weight, Advances &amp; Customer Service Isolation
        </h3>
        <p className="text-xs text-gray-600">
          Final payable quantity uses verified mill weighbridge accepted weight; customer-owned milling
          services are strictly separated from company-owned purchases &amp; stock.
        </p>
      </div>

      {/* Section 8 Dashboard Cards (Strict Ownership Separation) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-emerald-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-emerald-800 uppercase">
            Company Purchases
          </div>
          <div className="text-xl font-bold text-emerald-900 mt-1">
            {Number(s.company_purchase_qty_kg ?? 0).toLocaleString()} kg
          </div>
          <div className="text-[11px] text-gray-500">COMPANY_PURCHASE only</div>
        </div>
        <div className="bg-white border border-amber-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-amber-800 uppercase">
            Customer Milling Stock
          </div>
          <div className="text-xl font-bold text-amber-900 mt-1">
            {Number(s.customer_service_qty_kg ?? 0).toLocaleString()} kg
          </div>
          <div className="text-[11px] text-gray-500">
            {s.customer_service_jobs_count ?? 0} service jobs (separate)
          </div>
        </div>
        <div className="bg-white border border-red-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-red-700 uppercase">
            Weight Discrepancies
          </div>
          <div className="text-xl font-bold text-red-700 mt-1">
            {s.unresolved_discrepancies ?? 0}
          </div>
          <div className="text-[11px] text-gray-500">
            On hold: {s.purchases_on_discrepancy_hold ?? 0} purchases
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Outstanding Advances
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            LKR {Number(s.outstanding_advance_balance_lkr ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-amber-700">
            Pending approval: {s.advances_pending_approval ?? 0}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Service Fee / Schedules
          </div>
          <div className="text-xl font-bold text-emerald-800 mt-1">
            LKR {Number(s.milling_service_fee_total_lkr ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500">
            Payment tranches: {s.scheduled_installments_count ?? 0}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {(
          [
            ['discrepancies', 'Field vs Mill Weight Discrepancies'],
            ['advances', 'Farmer Advances (SoD)'],
            ['customer_service', 'Customer-Owned Milling Service'],
            ['schedules', 'Full / Partial / Scheduled Payments'],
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

      {/* 1. Discrepancies */}
      {tab === 'discrepancies' && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left">Field Weight</th>
                <th className="px-3 py-2 text-left">Mill Net Weight</th>
                <th className="px-3 py-2 text-left">Variance</th>
                <th className="px-3 py-2 text-left">Explanation</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2 text-right">Management Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(dash?.discrepancies || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                    No unresolved field vs mill weighbridge discrepancies recorded.
                  </td>
                </tr>
              ) : (
                (dash?.discrepancies || []).map((d: any) => (
                  <tr key={d.id}>
                    <td className="px-3 py-2 font-mono">{d.field_weight_kg} kg</td>
                    <td className="px-3 py-2 font-mono font-semibold">{d.mill_net_weight_kg} kg</td>
                    <td className="px-3 py-2 font-mono text-red-700 font-semibold">
                      {d.difference_kg} kg ({d.difference_pct}%)
                    </td>
                    <td className="px-3 py-2 text-gray-600">{d.investigation_explanation || '—'}</td>
                    <td className="px-3 py-2">{d.status}</td>
                    <td className="px-3 py-2 text-right space-x-1">
                      {['OPEN_INVESTIGATION', 'PENDING_APPROVAL'].includes(d.status) &&
                      d.procurement_officer_id !== currentUserId ? (
                        <>
                          <button
                            onClick={() =>
                              void handleDecideDiscrepancy(d.id, 'APPROVE_HOLD_RELEASED')
                            }
                            className="px-2 py-1 bg-emerald-600 text-white rounded"
                          >
                            Approve &amp; Release
                          </button>
                          <button
                            onClick={() => void handleDecideDiscrepancy(d.id, 'REJECT')}
                            className="px-2 py-1 bg-red-600 text-white rounded"
                          >
                            Reject
                          </button>
                        </>
                      ) : d.procurement_officer_id === currentUserId ? (
                        <span className="text-amber-700">SoD locked</span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 2. Farmer Advances */}
      {tab === 'advances' && (
        <div className="space-y-4">
          <form
            onSubmit={handleRequestAdvance}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end text-xs"
          >
            <select
              value={advForm.farmer_id}
              onChange={(e) => setAdvForm({ ...advForm, farmer_id: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            >
              <option value="">Verified Farmer...</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.farmer_code} · {f.full_name}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={advForm.requested_amount_lkr}
              onChange={(e) => setAdvForm({ ...advForm, requested_amount_lkr: e.target.value })}
              placeholder="Amount (LKR)"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              value={advForm.agreement_ref}
              onChange={(e) => setAdvForm({ ...advForm, agreement_ref: e.target.value })}
              placeholder="Agreement Ref (optional)"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            />
            <input
              value={advForm.reason}
              onChange={(e) => setAdvForm({ ...advForm, reason: e.target.value })}
              placeholder="Advance business reason"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Request Advance
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Code</th>
                  <th className="px-3 py-2 text-right">Requested (LKR)</th>
                  <th className="px-3 py-2 text-right">Unallocated Balance</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.advances || []).map((a: any) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{a.advance_code}</td>
                    <td className="px-3 py-2 text-right font-semibold">
                      LKR {Number(a.requested_amount_lkr).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right text-amber-800 font-semibold">
                      LKR {Number(a.unallocated_balance_lkr).toLocaleString()}
                    </td>
                    <td className="px-3 py-2">{a.status}</td>
                    <td className="px-3 py-2 text-right">
                      {a.status === 'PENDING_APPROVAL' && a.requested_by !== currentUserId ? (
                        <button
                          onClick={() => void handleApproveAdvance(a.id)}
                          className="px-2 py-1 bg-emerald-600 text-white rounded"
                        >
                          Approve (SoD)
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

      {/* 3. Customer-Owned Milling Service Receiving */}
      {tab === 'customer_service' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCustomerReceiving}
            className="bg-white border border-amber-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end text-xs"
          >
            <select
              value={custForm.mill_id}
              onChange={(e) => setCustForm({ ...custForm, mill_id: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            >
              <option value="">Mill...</option>
              {mills.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Customer Name"
              value={custForm.customer_name}
              onChange={(e) => setCustForm({ ...custForm, customer_name: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              placeholder="Contract Ref"
              value={custForm.contract_ref}
              onChange={(e) => setCustForm({ ...custForm, contract_ref: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <select
              value={custForm.variety_id}
              onChange={(e) => setCustForm({ ...custForm, variety_id: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            >
              <option value="">Variety...</option>
              {varieties.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={custForm.accepted_qty_kg}
              onChange={(e) => setCustForm({ ...custForm, accepted_qty_kg: e.target.value })}
              placeholder="Accepted Qty (kg)"
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <button
              type="submit"
              className="bg-amber-700 hover:bg-amber-800 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Receive Customer Paddy
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Service Job #</th>
                  <th className="px-3 py-2 text-left">Customer</th>
                  <th className="px-3 py-2 text-right">Accepted Qty</th>
                  <th className="px-3 py-2 text-left">Ownership Contract</th>
                  <th className="px-3 py-2 text-right">Service Fee (LKR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.customer_receivings || []).map((c: any) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-mono font-semibold text-amber-800">
                      {c.service_job_no}
                    </td>
                    <td className="px-3 py-2 font-medium">{c.customer_name}</td>
                    <td className="px-3 py-2 text-right font-mono">{c.accepted_qty_kg} kg</td>
                    <td className="px-3 py-2">
                      Whole:{c.whole_rice_owner} · Broken:{c.broken_rice_owner} · Bran:{c.bran_owner}{' '}
                      · Husk:{c.husk_owner}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      LKR {Number(c.milling_fee_lkr).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Scheduled Installments */}
      {tab === 'schedules' && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-xs">
          <div className="font-semibold text-gray-900 mb-2">
            Configured Full / Partial / Scheduled Payment Tranches ({purchases.length} purchases)
          </div>
          {(dash?.schedules || []).length === 0 ? (
            <p className="text-gray-500">
              No installment schedules configured yet. Use M13 payment-schedule API for multi-tranche
              settlements.
            </p>
          ) : (
            <div className="space-y-2">
              {(dash?.schedules || []).map((sc: any) => (
                <div key={sc.id} className="border rounded p-2 flex justify-between">
                  <span>
                    #{sc.installment_no} ({sc.arrangement_type}) · Due: {sc.due_date}
                  </span>
                  <span className="font-semibold">
                    LKR {Number(sc.scheduled_amount_lkr).toLocaleString()} ({sc.status})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
