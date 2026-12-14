import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { M04HrExtendedAPI } from '../services/endpoints';

interface Props {
  employees: Array<{ id: string; first_name: string; last_name: string; employee_id?: string }>;
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

export function HrExtendedPanel({ employees, onNotify }: Props) {
  const [tab, setTab] = useState<'advances' | 'loans' | 'performance' | 'documents'>('advances');
  const [advances, setAdvances] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [performance, setPerformance] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);

  const [advForm, setAdvForm] = useState({
    employee_id: '',
    request_date: '2026-12-15',
    amount_lkr: '',
    reason: '',
  });
  const [loanForm, setLoanForm] = useState({
    employee_id: '',
    start_date: '2026-12-15',
    principal_lkr: '',
    monthly_installment_lkr: '',
    purpose: '',
  });
  const [perfForm, setPerfForm] = useState({
    employee_id: '',
    review_period: '2026-Q4',
    rating: '4.5',
    strengths: '',
  });
  const [docForm, setDocForm] = useState({
    employee_id: '',
    category: 'NIC_COPY',
    title: '',
    file_name: '',
    mime_type: 'application/pdf',
    file_size_bytes: '100000',
    storage_ref: '',
  });

  const loadAll = useCallback(async () => {
    const [aRes, lRes, pRes, dRes] = await Promise.all([
      M04HrExtendedAPI.listAdvances().catch(() => ({ data: [] })),
      M04HrExtendedAPI.listLoans().catch(() => ({ data: [] })),
      M04HrExtendedAPI.listPerformance().catch(() => ({ data: [] })),
      M04HrExtendedAPI.listDocuments().catch(() => ({ data: [] })),
    ]);
    setAdvances(Array.isArray(aRes.data) ? aRes.data : []);
    setLoans(Array.isArray(lRes.data) ? lRes.data : []);
    setPerformance(Array.isArray(pRes.data) ? pRes.data : []);
    setDocuments(Array.isArray(dRes.data) ? dRes.data : []);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['advances', `Salary Advances (${advances.length})`],
              ['loans', `Employee Loans (${loans.length})`],
              ['performance', `Performance Reviews (${performance.length})`],
              ['documents', `HR Documents (${documents.length})`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === k
                  ? 'bg-emerald-800 text-amber-50'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 text-xs">
          <Link
            to="/hr-planning?tab=attendance"
            className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold"
          >
            Attendance, Leave & Payroll →
          </Link>
          <Link
            to="/mills"
            className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold"
          >
            Workplace Transfers →
          </Link>
        </div>
      </div>

      {tab === 'advances' && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await M04HrExtendedAPI.createAdvance({
                  ...advForm,
                  amount_lkr: Number(advForm.amount_lkr),
                });
                onNotify('Salary advance submitted (pending SoD approval)', 'success');
                setAdvForm((p) => ({ ...p, amount_lkr: '', reason: '' }));
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Failed to request advance', 'error');
              }
            }}
            className="grid grid-cols-1 md:grid-cols-5 gap-2"
          >
            <select
              required
              value={advForm.employee_id}
              onChange={(e) => setAdvForm((p) => ({ ...p, employee_id: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="">Employee *</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.first_name} {e.last_name}
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              value={advForm.request_date}
              onChange={(e) => setAdvForm((p) => ({ ...p, request_date: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <input
              type="number"
              required
              value={advForm.amount_lkr}
              onChange={(e) => setAdvForm((p) => ({ ...p, amount_lkr: e.target.value }))}
              placeholder="Amount LKR *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <input
              required
              value={advForm.reason}
              onChange={(e) => setAdvForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Reason *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
            >
              + Request Advance
            </button>
          </form>
          <ul className="divide-y text-sm">
            {advances.map((a) => (
              <li key={a.id} className="py-2 flex items-center justify-between">
                <span>
                  <strong className="font-mono text-xs text-emerald-800 mr-2">{a.advance_code}</strong>
                  LKR {Number(a.amount_lkr).toLocaleString()} · {a.reason}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-xs font-semibold">{a.status}</span>
                  {a.status === 'PENDING_APPROVAL' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await M04HrExtendedAPI.approveAdvance(a.id);
                          onNotify(`${a.advance_code} approved`, 'success');
                          await loadAll();
                        } catch (err: any) {
                          onNotify(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                        }
                      }}
                      className="px-2 py-1 text-xs bg-emerald-700 text-white rounded"
                    >
                      Approve
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'loans' && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await M04HrExtendedAPI.createLoan({
                  ...loanForm,
                  principal_lkr: Number(loanForm.principal_lkr),
                  monthly_installment_lkr: Number(loanForm.monthly_installment_lkr),
                });
                onNotify('Employee loan requested (pending SoD approval)', 'success');
                setLoanForm((p) => ({ ...p, principal_lkr: '', monthly_installment_lkr: '', purpose: '' }));
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Failed to create loan', 'error');
              }
            }}
            className="grid grid-cols-1 md:grid-cols-5 gap-2"
          >
            <select
              required
              value={loanForm.employee_id}
              onChange={(e) => setLoanForm((p) => ({ ...p, employee_id: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="">Employee *</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.first_name} {e.last_name}
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              value={loanForm.principal_lkr}
              onChange={(e) => setLoanForm((p) => ({ ...p, principal_lkr: e.target.value }))}
              placeholder="Principal LKR *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <input
              type="number"
              required
              value={loanForm.monthly_installment_lkr}
              onChange={(e) => setLoanForm((p) => ({ ...p, monthly_installment_lkr: e.target.value }))}
              placeholder="Monthly Installment *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <input
              required
              value={loanForm.purpose}
              onChange={(e) => setLoanForm((p) => ({ ...p, purpose: e.target.value }))}
              placeholder="Purpose *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
            >
              + Request Loan
            </button>
          </form>
          <ul className="divide-y text-sm">
            {loans.map((l) => (
              <li key={l.id} className="py-2 flex items-center justify-between">
                <span>
                  <strong className="font-mono text-xs text-emerald-800 mr-2">{l.loan_code}</strong>
                  Principal: LKR {Number(l.principal_lkr).toLocaleString()} · Balance: LKR{' '}
                  {Number(l.remaining_balance_lkr).toLocaleString()}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-xs font-semibold">{l.status}</span>
                  {l.status === 'PENDING_APPROVAL' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await M04HrExtendedAPI.approveLoan(l.id);
                          onNotify(`${l.loan_code} approved`, 'success');
                          await loadAll();
                        } catch (err: any) {
                          onNotify(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                        }
                      }}
                      className="px-2 py-1 text-xs bg-emerald-700 text-white rounded"
                    >
                      Approve
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'performance' && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await M04HrExtendedAPI.createPerformance({
                  ...perfForm,
                  rating: Number(perfForm.rating),
                });
                onNotify('Performance review recorded', 'success');
                setPerfForm((p) => ({ ...p, strengths: '' }));
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Failed to record review', 'error');
              }
            }}
            className="grid grid-cols-1 md:grid-cols-5 gap-2"
          >
            <select
              required
              value={perfForm.employee_id}
              onChange={(e) => setPerfForm((p) => ({ ...p, employee_id: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="">Employee *</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.first_name} {e.last_name}
                </option>
              ))}
            </select>
            <input
              required
              value={perfForm.review_period}
              onChange={(e) => setPerfForm((p) => ({ ...p, review_period: e.target.value }))}
              placeholder="Period (2026-Q4) *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <input
              type="number"
              step="0.1"
              min="1"
              max="5"
              required
              value={perfForm.rating}
              onChange={(e) => setPerfForm((p) => ({ ...p, rating: e.target.value }))}
              placeholder="Rating (1-5) *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <input
              value={perfForm.strengths}
              onChange={(e) => setPerfForm((p) => ({ ...p, strengths: e.target.value }))}
              placeholder="Key Strengths"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
            >
              + Record Review
            </button>
          </form>
          <ul className="divide-y text-sm">
            {performance.map((r) => (
              <li key={r.id} className="py-2 flex justify-between">
                <span>
                  <strong>{r.review_period}</strong> · {r.strengths || 'Standard appraisal'}
                </span>
                <span className="font-bold text-amber-700">{r.rating} / 5.00</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'documents' && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await M04HrExtendedAPI.uploadDocument({
                  ...docForm,
                  file_size_bytes: Number(docForm.file_size_bytes),
                });
                onNotify('HR document recorded', 'success');
                setDocForm((p) => ({ ...p, title: '', file_name: '', storage_ref: '' }));
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Document upload failed', 'error');
              }
            }}
            className="grid grid-cols-1 md:grid-cols-5 gap-2"
          >
            <select
              required
              value={docForm.employee_id}
              onChange={(e) => setDocForm((p) => ({ ...p, employee_id: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="">Employee *</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.first_name} {e.last_name}
                </option>
              ))}
            </select>
            <select
              value={docForm.category}
              onChange={(e) => setDocForm((p) => ({ ...p, category: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="NIC_COPY">NIC Copy</option>
              <option value="APPOINTMENT_LETTER">Appointment Letter</option>
              <option value="BANK_BOOK">Bank Book</option>
              <option value="MEDICAL">Medical</option>
              <option value="GN_CERTIFICATE">GN Certificate</option>
            </select>
            <input
              required
              value={docForm.title}
              onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Title *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <input
              required
              value={docForm.file_name}
              onChange={(e) => setDocForm((p) => ({ ...p, file_name: e.target.value, storage_ref: `/hr/${e.target.value}` }))}
              placeholder="File Name (nic.pdf) *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
            >
              + Upload HR Doc
            </button>
          </form>
          <ul className="divide-y text-sm">
            {documents.map((d) => (
              <li key={d.id} className="py-2 flex justify-between">
                <span>
                  <strong>{d.category}</strong> · {d.title} ({d.file_name})
                </span>
                <span className="text-xs text-stone-500">{d.mime_type}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
