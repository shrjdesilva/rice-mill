import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Toast, useToast } from '../components/Toast';
import { FinanceAPI } from '../services/endpoints';
import { useAuthStore } from '../hooks/useAuthStore';

export default function FinanceBiPage() {
  const { user, hasPermission } = useAuthStore();
  const { toasts, addToast, removeToast } = useToast();

  const canConfigure = hasPermission('finance', 'configure');
  const canPost = hasPermission('finance', 'post');
  const canApprove = hasPermission('finance', 'approve');

  const [tab, setTab] = useState<'bi' | 'coa' | 'journals' | 'statements'>('bi');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [journals, setJournals] = useState<any[]>([]);
  const [statements, setStatements] = useState<any>(null);
  const [bi, setBi] = useState<any>(null);

  const [jeForm, setJeForm] = useState({
    description: '',
    debit_account_id: '',
    credit_account_id: '',
    amount_lkr: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [accRes, jeRes, stmtRes, biRes] = await Promise.all([
        FinanceAPI.listAccounts().catch(() => ({ data: [] })),
        FinanceAPI.listJournals().catch(() => ({ data: [] })),
        FinanceAPI.getFinancialStatements().catch(() => ({ data: null })),
        FinanceAPI.getBiOverview().catch(() => ({ data: null })),
      ]);
      setAccounts(Array.isArray(accRes.data) ? accRes.data : []);
      setJournals(Array.isArray(jeRes.data) ? jeRes.data : []);
      setStatements(stmtRes.data);
      setBi(biRes.data);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load finance & BI data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSeedCoa = async () => {
    try {
      const res = await FinanceAPI.seedStarterCoa();
      addToast(`Seeded ${res.data?.created ?? 0} Sri Lankan Rice Mill COA accounts`, 'success');
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to seed COA', 'error');
    }
  };

  const handleCreateJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(jeForm.amount_lkr);
    try {
      const res = await FinanceAPI.createJournal({
        entry_date: new Date().toISOString().slice(0, 10),
        description: jeForm.description,
        lines: [
          { account_id: jeForm.debit_account_id, debit_lkr: amt, credit_lkr: 0 },
          { account_id: jeForm.credit_account_id, debit_lkr: 0, credit_lkr: amt },
        ],
      });
      addToast(`Journal ${res.data?.entry_number} submitted for GL approval`, 'success');
      setJeForm({ description: '', debit_account_id: '', credit_account_id: '', amount_lkr: '' });
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Journal entry submission failed', 'error');
    }
  };

  return (
    <MainLayout title="Finance, Accounting & Management BI">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Double-Entry Finance, Accounting & Executive BI (M36)
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Sri Lankan Chart of Accounts, balanced General Ledger journals with SoD & reversals, Financial Statements, and live ERP KPIs
            </p>
          </div>
          <div className="flex gap-2">
            {(
              [
                ['bi', 'Executive BI'],
                ['coa', `Chart of Accounts (${accounts.length})`],
                ['journals', `Journals (${journals.length})`],
                ['statements', 'Trial Balance / P&L / BS'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  tab === k
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'bi' && bi && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg shadow p-5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                Procurement & Farmer Payables
              </h3>
              <div className="text-sm text-gray-600">
                Approved Purchases: <strong>{bi.procurement.approved_purchases_count}</strong> (
                {Number(bi.procurement.total_accepted_paddy_kg).toLocaleString()} kg)
              </div>
              <div className="text-sm text-gray-600">
                Total Purchases:{' '}
                <strong>LKR {Number(bi.procurement.total_purchases_lkr).toLocaleString()}</strong>
              </div>
              <div className="text-sm text-gray-600">
                Farmer Paid:{' '}
                <strong className="text-emerald-700">
                  LKR {Number(bi.procurement.total_farmer_paid_lkr).toLocaleString()}
                </strong>
              </div>
              <div className="text-base font-bold text-amber-800 border-t pt-2">
                Net Farmer Payable: LKR{' '}
                {Number(bi.procurement.net_farmer_payable_lkr).toLocaleString()}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                Milling & Production
              </h3>
              <div className="text-sm text-gray-600">
                Total Batches: <strong>{bi.production.total_batches}</strong>
              </div>
              <div className="text-sm text-gray-600">
                Completed Batches: <strong>{bi.production.completed_batches}</strong>
              </div>
              <div className="text-base font-bold text-gray-900 border-t pt-2">
                Total Milled Input: {Number(bi.production.total_milled_input_kg).toLocaleString()} kg
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                Sales & Customer Receivables
              </h3>
              <div className="text-sm text-gray-600">
                Gross Invoiced ({bi.commercial.invoice_count}):{' '}
                <strong>LKR {Number(bi.commercial.gross_invoiced_lkr).toLocaleString()}</strong>
              </div>
              <div className="text-sm text-gray-600">
                Credit Notes:{' '}
                <strong>LKR {Number(bi.commercial.credit_notes_lkr).toLocaleString()}</strong>
              </div>
              <div className="text-sm text-gray-600">
                Collected:{' '}
                <strong className="text-emerald-700">
                  LKR {Number(bi.commercial.total_collected_lkr).toLocaleString()}
                </strong>
              </div>
              <div className="text-base font-bold text-indigo-800 border-t pt-2">
                Net Receivable: LKR {Number(bi.commercial.net_receivable_lkr).toLocaleString()}
              </div>
              {bi.commercial.suspended_credit_orders > 0 && (
                <div className="text-xs font-semibold text-red-700">
                  ⚠️ {bi.commercial.suspended_credit_orders} credit-suspended order(s) pending review
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'coa' && (
          <div className="space-y-4">
            {canConfigure && (
              <div className="flex justify-end">
                <button
                  onClick={() => void handleSeedCoa()}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700"
                >
                  Seed Sri Lankan Rice Mill Chart of Accounts
                </button>
              </div>
            )}
            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Code</th>
                    <th className="px-4 py-3 text-left font-semibold">Account Name</th>
                    <th className="px-4 py-3 text-left font-semibold">Type</th>
                    <th className="px-4 py-3 text-left font-semibold">Sub-Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {accounts.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                        {a.account_code}
                      </td>
                      <td className="px-4 py-3 font-medium">{a.account_name}</td>
                      <td className="px-4 py-3">{a.account_type}</td>
                      <td className="px-4 py-3 text-gray-600">{a.sub_type}</td>
                    </tr>
                  ))}
                  {accounts.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                        No accounts configured yet. Seed the starter Chart of Accounts above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'journals' && (
          <div className="space-y-4">
            {canPost && (
              <form
                onSubmit={handleCreateJournal}
                className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-5 gap-2"
              >
                <input
                  type="text"
                  required
                  value={jeForm.description}
                  onChange={(e) => setJeForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Journal Description *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <select
                  required
                  value={jeForm.debit_account_id}
                  onChange={(e) => setJeForm((p) => ({ ...p, debit_account_id: e.target.value }))}
                  className="px-3 py-2 border rounded text-sm"
                >
                  <option value="">Debit Account *</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.account_code} – {a.account_name}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={jeForm.credit_account_id}
                  onChange={(e) => setJeForm((p) => ({ ...p, credit_account_id: e.target.value }))}
                  className="px-3 py-2 border rounded text-sm"
                >
                  <option value="">Credit Account *</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.account_code} – {a.account_name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={jeForm.amount_lkr}
                  onChange={(e) => setJeForm((p) => ({ ...p, amount_lkr: e.target.value }))}
                  placeholder="Amount (LKR) *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
                >
                  + Submit Journal
                </button>
              </form>
            )}

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Entry #</th>
                    <th className="px-4 py-3 text-left font-semibold">Date / Description</th>
                    <th className="px-4 py-3 text-right font-semibold">Debit / Credit LKR</th>
                    <th className="px-4 py-3 text-left font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {journals.map((j) => {
                    const isSelf = j.submitted_by === user?.id;
                    return (
                      <tr key={j.id}>
                        <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                          {j.entry_number}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{j.description}</div>
                          <div className="text-xs text-gray-500">{j.entry_date}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          LKR {Number(j.total_debit_lkr).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">{j.status}</td>
                        <td className="px-4 py-3 text-right space-x-2">
                          {j.status === 'PENDING_APPROVAL' && canApprove && !isSelf && (
                            <button
                              onClick={async () => {
                                await FinanceAPI.postJournal(j.id);
                                addToast('Journal posted to General Ledger', 'success');
                                await loadAll();
                              }}
                              className="px-2 py-1 bg-green-600 text-white rounded text-xs"
                            >
                              Approve & Post
                            </button>
                          )}
                          {j.status === 'PENDING_APPROVAL' && isSelf && (
                            <span className="text-xs text-amber-700">SoD blocked</span>
                          )}
                          {j.status === 'POSTED' && canApprove && (
                            <button
                              onClick={async () => {
                                const reason = window.prompt('Enter mandatory reversal reason:');
                                if (!reason?.trim()) return;
                                await FinanceAPI.reverseJournal(j.id, reason.trim());
                                addToast('Reversing journal entry posted', 'warning');
                                await loadAll();
                              }}
                              className="text-red-600 hover:underline text-xs font-medium"
                            >
                              Reverse
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {journals.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                        No journal entries yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'statements' && statements && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-xs font-semibold text-gray-500 uppercase">
                  Trial Balance Check
                </div>
                <div className="text-lg font-bold mt-1">
                  {statements.trial_balance.is_balanced ? '✅ BALANCED' : '❌ UNBALANCED'}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  Dr LKR {Number(statements.trial_balance.grand_total_debit_lkr).toLocaleString()} =
                  Cr LKR {Number(statements.trial_balance.grand_total_credit_lkr).toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-xs font-semibold text-gray-500 uppercase">Profit & Loss</div>
                <div className="text-lg font-bold text-emerald-700 mt-1">
                  Net Profit: LKR {Number(statements.profit_and_loss.net_profit_lkr).toLocaleString()}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  Rev {Number(statements.profit_and_loss.total_revenue_lkr).toLocaleString()} − Exp{' '}
                  {Number(statements.profit_and_loss.total_expense_lkr).toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-xs font-semibold text-gray-500 uppercase">Balance Sheet</div>
                <div className="text-lg font-bold mt-1">
                  {statements.balance_sheet.is_balanced ? '✅ BALANCED' : '❌ CHECK'}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  Assets LKR {Number(statements.balance_sheet.total_assets_lkr).toLocaleString()} =
                  L+E LKR{' '}
                  {Number(statements.balance_sheet.total_liabilities_and_equity_lkr).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Account</th>
                    <th className="px-4 py-3 text-left font-semibold">Type</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Debit</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Credit</th>
                    <th className="px-4 py-3 text-right font-semibold">Balance (LKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {statements.trial_balance.rows.map((r: any) => (
                    <tr key={r.account_id}>
                      <td className="px-4 py-2 font-medium">
                        {r.account_code} – {r.account_name}
                      </td>
                      <td className="px-4 py-2 text-xs text-gray-600">{r.account_type}</td>
                      <td className="px-4 py-2 text-right">
                        {Number(r.total_debit_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {Number(r.total_credit_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right font-semibold">
                        {Number(r.balance_lkr).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
