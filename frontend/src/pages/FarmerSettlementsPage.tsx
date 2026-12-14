import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Toast, useToast } from '../components/Toast';
import { FarmersAPI, FarmerSettlementsAPI } from '../services/endpoints';
import { useAuthStore } from '../hooks/useAuthStore';

export default function FarmerSettlementsPage() {
  const { user, hasPermission } = useAuthStore();
  const { toasts, addToast, removeToast } = useToast();

  const canCreate = hasPermission('procurement', 'create');
  const canApprove = hasPermission('finance', 'approve');
  const canAllocate = hasPermission('finance', 'post');

  const [farmers, setFarmers] = useState<Array<{ id: string; farmer_code: string; full_name: string }>>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [selectedFarmerId, setSelectedFarmerId] = useState('');
  const [ledgerData, setLedgerData] = useState<any>(null);

  const [paymentForm, setPaymentForm] = useState({
    farmer_id: '',
    payment_type: 'SETTLEMENT',
    payment_method: 'CASH',
    payment_date: new Date().toISOString().slice(0, 10),
    amount_lkr: '',
    bank_name: '',
    bank_reference: '',
    cheque_number: '',
    notes: '',
  });

  const loadBase = useCallback(async () => {
    try {
      const [farmersRes, paymentsRes] = await Promise.all([
        FarmersAPI.listFarmers({ page: 1, limit: 100 }),
        FarmerSettlementsAPI.listPayments(),
      ]);
      setFarmers(farmersRes.data?.data ?? []);
      setPayments(Array.isArray(paymentsRes.data) ? paymentsRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load farmer settlements', 'error');
    }
  }, [addToast]);

  const loadLedger = useCallback(
    async (farmerId: string) => {
      if (!farmerId) {
        setLedgerData(null);
        return;
      }
      try {
        const res = await FarmerSettlementsAPI.getFarmerLedger(farmerId);
        setLedgerData(res.data);
      } catch (err: any) {
        addToast(err.response?.data?.message || 'Failed to load farmer ledger', 'error');
      }
    },
    [addToast],
  );

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (selectedFarmerId) {
      void loadLedger(selectedFarmerId);
    }
  }, [selectedFarmerId, loadLedger]);

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await FarmerSettlementsAPI.createPayment({
        ...paymentForm,
        amount_lkr: Number(paymentForm.amount_lkr),
        bank_name: paymentForm.bank_name || undefined,
        bank_reference: paymentForm.bank_reference || undefined,
        cheque_number: paymentForm.cheque_number || undefined,
        notes: paymentForm.notes || undefined,
      });
      addToast(`Payment request ${res.data?.payment_number} submitted for finance approval`, 'success');
      setPaymentForm((p) => ({ ...p, amount_lkr: '', bank_reference: '', cheque_number: '' }));
      await loadBase();
      if (selectedFarmerId) await loadLedger(selectedFarmerId);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to submit payment request', 'error');
    }
  };

  const handleReviewPayment = async (id: string, action: 'approve' | 'reject') => {
    const notes = window.prompt(action === 'approve' ? 'Approval notes:' : 'Rejection reason:');
    if (!notes || !notes.trim()) return;
    try {
      if (action === 'approve') {
        await FarmerSettlementsAPI.approvePayment(id, notes.trim());
        addToast('Farmer payment approved', 'success');
      } else {
        await FarmerSettlementsAPI.rejectPayment(id, notes.trim());
        addToast('Farmer payment rejected', 'success');
      }
      await loadBase();
      if (selectedFarmerId) await loadLedger(selectedFarmerId);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Review failed', 'error');
    }
  };

  const handleReversePayment = async (id: string) => {
    const reason = window.prompt('Enter mandatory reversal reason:');
    if (!reason || !reason.trim()) return;
    try {
      await FarmerSettlementsAPI.reversePayment(id, reason.trim());
      addToast('Farmer payment reversed and allocations restored', 'success');
      await loadBase();
      if (selectedFarmerId) await loadLedger(selectedFarmerId);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Reversal failed', 'error');
    }
  };

  const handleAllocatePrompt = async (payment: any) => {
    const purchaseId = window.prompt('Enter Purchase UUID to allocate against:');
    if (!purchaseId?.trim()) return;
    const amountStr = window.prompt(
      `Enter amount to allocate (max unallocated LKR ${payment.unallocated_amount_lkr}):`,
      String(payment.unallocated_amount_lkr),
    );
    if (!amountStr || Number.isNaN(Number(amountStr))) return;
    try {
      await FarmerSettlementsAPI.allocatePayment(payment.id, {
        purchase_id: purchaseId.trim(),
        allocated_amount_lkr: Number(amountStr),
      });
      addToast('Payment allocated against purchase', 'success');
      await loadBase();
      if (selectedFarmerId) await loadLedger(selectedFarmerId);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Allocation failed', 'error');
    }
  };

  return (
    <MainLayout title="Farmer Settlements & Ledger">
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Farmer Payments, Advances & Payable Ledger (M16)
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Cash, bank, and cheque settlements with finance SoD approval, bill-to-bill purchase allocations, and audited reversals
          </p>
        </div>

        {/* Farmer Ledger Selector & Summary */}
        <div className="bg-white rounded-lg shadow p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-semibold text-gray-700">Inspect Farmer Ledger:</label>
            <select
              value={selectedFarmerId}
              onChange={(e) => setSelectedFarmerId(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm min-w-[260px]"
            >
              <option value="">Select a farmer...</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.farmer_code} – {f.full_name}
                </option>
              ))}
            </select>
          </div>

          {ledgerData && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border">
                  <div className="text-xs text-gray-500">Approved Purchases</div>
                  <div className="text-lg font-bold text-gray-900">
                    LKR {Number(ledgerData.summary.total_approved_purchases_lkr).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="text-xs text-emerald-700">Settlements Paid</div>
                  <div className="text-lg font-bold text-emerald-900">
                    LKR {Number(ledgerData.summary.total_paid_settlements_lkr).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="text-xs text-blue-700">Advances Paid</div>
                  <div className="text-lg font-bold text-blue-900">
                    LKR {Number(ledgerData.summary.total_advances_lkr).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="text-xs text-amber-800">Net Outstanding Payable</div>
                  <div className="text-lg font-bold text-amber-900">
                    LKR {Number(ledgerData.summary.net_outstanding_payable_lkr).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg">
                <table className="min-w-full divide-y divide-gray-200 text-xs">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Date</th>
                      <th className="px-3 py-2 text-left font-semibold">Type</th>
                      <th className="px-3 py-2 text-left font-semibold">Reference</th>
                      <th className="px-3 py-2 text-right font-semibold">Payable (+)</th>
                      <th className="px-3 py-2 text-right font-semibold">Paid (−)</th>
                      <th className="px-3 py-2 text-right font-semibold">Running Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {ledgerData.ledger.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-3 py-4 text-center text-gray-500">
                          No approved purchases or payments for this farmer yet.
                        </td>
                      </tr>
                    ) : (
                      ledgerData.ledger.map((row: any, idx: number) => (
                        <tr key={`${row.reference}-${idx}`}>
                          <td className="px-3 py-2">{row.date}</td>
                          <td className="px-3 py-2">{row.type}</td>
                          <td className="px-3 py-2 font-mono">{row.reference}</td>
                          <td className="px-3 py-2 text-right">
                            {row.credit_lkr ? `LKR ${row.credit_lkr.toLocaleString()}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right text-emerald-700">
                            {row.debit_lkr ? `LKR ${row.debit_lkr.toLocaleString()}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold">
                            LKR {row.running_balance_lkr.toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* New Payment Request */}
        {canCreate && (
          <form onSubmit={handleCreatePayment} className="bg-white rounded-lg shadow p-5 space-y-3">
            <h3 className="font-semibold text-gray-900">Submit Farmer Payment / Advance Request</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
              <select
                required
                value={paymentForm.farmer_id}
                onChange={(e) => setPaymentForm((p) => ({ ...p, farmer_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Farmer *</option>
                {farmers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.farmer_code} – {f.full_name}
                  </option>
                ))}
              </select>
              <select
                value={paymentForm.payment_type}
                onChange={(e) => setPaymentForm((p) => ({ ...p, payment_type: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="SETTLEMENT">Settlement</option>
                <option value="ADVANCE">Advance</option>
              </select>
              <select
                value={paymentForm.payment_method}
                onChange={(e) => setPaymentForm((p) => ({ ...p, payment_method: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CHEQUE">Cheque</option>
              </select>
              <input
                type="number"
                step="0.01"
                required
                value={paymentForm.amount_lkr}
                onChange={(e) => setPaymentForm((p) => ({ ...p, amount_lkr: e.target.value }))}
                placeholder="Amount (LKR) *"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
              >
                Submit Payment
              </button>
            </div>
          </form>
        )}

        {/* Payment Queue */}
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Payment #</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Farmer</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Type / Method</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Amount (LKR)</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Unallocated</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                    No farmer payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => {
                  const isSelf = p.submitted_by === user?.id;
                  return (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                        {p.payment_number}
                      </td>
                      <td className="px-4 py-3 text-gray-900">
                        {p.farmer?.farmer_code} – {p.farmer?.full_name}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {p.payment_type} · {p.payment_method}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        LKR {Number(p.amount_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700">
                        LKR {Number(p.unallocated_amount_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {p.status === 'PENDING_APPROVAL' && canApprove && !isSelf && (
                          <>
                            <button
                              onClick={() => void handleReviewPayment(p.id, 'approve')}
                              className="px-2 py-1 bg-green-600 text-white rounded text-xs"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => void handleReviewPayment(p.id, 'reject')}
                              className="px-2 py-1 bg-red-600 text-white rounded text-xs"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {p.status === 'PENDING_APPROVAL' && isSelf && (
                          <span className="text-xs text-amber-700">SoD blocked</span>
                        )}
                        {p.status === 'APPROVED' &&
                          canAllocate &&
                          Number(p.unallocated_amount_lkr) > 0 && (
                            <button
                              onClick={() => void handleAllocatePrompt(p)}
                              className="text-indigo-600 hover:underline text-xs font-medium"
                            >
                              Allocate
                            </button>
                          )}
                        {p.status === 'APPROVED' && canApprove && (
                          <button
                            onClick={() => void handleReversePayment(p.id)}
                            className="text-red-600 hover:underline text-xs font-medium"
                          >
                            Reverse
                          </button>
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
