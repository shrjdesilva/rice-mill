import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { Toast, useToast } from '../components/Toast';
import { DashboardAPI, EmployeesAPI, HrPlanningAPI } from '../services/endpoints';

export default function HrAndPlanningPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [tab, setTab] = useUrlTab(['attendance', 'leaves', 'payroll', 'planning'] as const, 'planning');

  const [mills, setMills] = useState<Array<{ id: string; name: string }>>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [payroll, setPayroll] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);

  const defaultMill = localStorage.getItem('selected_mill_id') || '';

  const [attForm, setAttForm] = useState({
    mill_id: defaultMill,
    employee_id: '',
    attendance_date: new Date().toISOString().slice(0, 10),
    shift_name: 'DAY_SHIFT',
    status: 'PRESENT',
    regular_hours: '8',
    overtime_hours: '0',
  });

  const [leaveForm, setLeaveForm] = useState({
    employee_id: '',
    leave_type: 'ANNUAL',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    days_requested: '1',
    reason: '',
  });

  const [payForm, setPayForm] = useState({
    mill_id: defaultMill,
    pay_period: new Date().toISOString().slice(0, 7),
    employee_id: '',
    basic_salary_lkr: '',
    overtime_pay_lkr: '0',
    allowances_lkr: '0',
    advance_deduction_lkr: '0',
    loan_deduction_lkr: '0',
  });

  const [schForm, setSchForm] = useState({
    mill_id: defaultMill,
    schedule_date: new Date().toISOString().slice(0, 10),
    shift_name: 'DAY_SHIFT',
    paddy_variety: 'Keeri Samba',
    planned_input_kg: '10000',
    benchmark_yield_percent: '60',
    priority: 'NORMAL',
  });

  const loadAll = useCallback(async () => {
    try {
      const [mRes, eRes, aRes, lRes, pRes, sRes] = await Promise.all([
        DashboardAPI.getOperationsOverview().catch(() => ({ data: { mills: [] } })),
        EmployeesAPI.listEmployees(1, 100).catch(() => ({ data: [] })),
        HrPlanningAPI.listAttendance().catch(() => ({ data: [] })),
        HrPlanningAPI.listLeaves().catch(() => ({ data: [] })),
        HrPlanningAPI.listPayroll().catch(() => ({ data: [] })),
        HrPlanningAPI.listSchedules().catch(() => ({ data: [] })),
      ]);
      setMills(mRes.data?.mills ?? []);
      const empList = Array.isArray(eRes.data) ? eRes.data : eRes.data?.data ?? [];
      setEmployees(empList);
      setAttendance(Array.isArray(aRes.data) ? aRes.data : []);
      setLeaves(Array.isArray(lRes.data) ? lRes.data : []);
      setPayroll(Array.isArray(pRes.data) ? pRes.data : []);
      setSchedules(Array.isArray(sRes.data) ? sRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load HR & Planning data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <MainLayout title="HR Operations, Payroll & Production Planning">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              HR Attendance, Leave, Payroll & Production Planning (M04, M21)
            </h2>
            <p className="text-sm text-gray-600">
              Segregation-of-duties leave & payroll approvals plus configurable 60%-benchmark milling schedules.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['planning', `Production Schedules (${schedules.length})`],
                ['attendance', `Attendance (${attendance.length})`],
                ['leaves', `Leave Requests (${leaves.length})`],
                ['payroll', `Payroll Runs (${payroll.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-3 py-2 rounded text-sm font-medium ${
                  tab === k ? 'bg-indigo-600 text-white' : 'bg-white border text-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'planning' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await HrPlanningAPI.createSchedule({
                    mill_id: schForm.mill_id,
                    schedule_date: schForm.schedule_date,
                    shift_name: schForm.shift_name,
                    paddy_variety: schForm.paddy_variety,
                    planned_input_kg: Number(schForm.planned_input_kg),
                    benchmark_yield_percent: Number(schForm.benchmark_yield_percent),
                    priority: schForm.priority,
                  });
                  addToast('Production schedule created', 'success');
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to create schedule', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <select
                required
                value={schForm.mill_id}
                onChange={(e) => setSchForm((p) => ({ ...p, mill_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Mill *</option>
                {mills.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={schForm.schedule_date}
                onChange={(e) => setSchForm((p) => ({ ...p, schedule_date: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="text"
                required
                value={schForm.paddy_variety}
                onChange={(e) => setSchForm((p) => ({ ...p, paddy_variety: e.target.value }))}
                placeholder="Paddy Variety *"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                required
                value={schForm.planned_input_kg}
                onChange={(e) => setSchForm((p) => ({ ...p, planned_input_kg: e.target.value }))}
                placeholder="Input kg *"
                className="px-3 py-2 border rounded text-sm"
              />
              <select
                value={schForm.priority}
                onChange={(e) => setSchForm((p) => ({ ...p, priority: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Schedule Run
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Date / Shift</th>
                    <th className="px-3 py-2">Variety</th>
                    <th className="px-3 py-2 text-right">Planned In (kg)</th>
                    <th className="px-3 py-2 text-right">Est. Out (kg)</th>
                    <th className="px-3 py-2 text-right">Actual / Var</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {schedules.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-mono text-xs font-semibold text-indigo-700">
                        {s.schedule_code}
                      </td>
                      <td className="px-3 py-2">
                        {String(s.schedule_date || '').slice(0, 10)} · {s.shift_name}
                      </td>
                      <td className="px-3 py-2">{s.paddy_variety}</td>
                      <td className="px-3 py-2 text-right">{Number(s.planned_input_kg).toLocaleString()}</td>
                      <td className="px-3 py-2 text-right">
                        {Number(s.planned_output_kg).toLocaleString()} ({s.benchmark_yield_percent}%)
                      </td>
                      <td className="px-3 py-2 text-right">
                        {s.actual_output_kg !== null
                          ? `${Number(s.actual_output_kg).toLocaleString()} (${Number(s.variance_kg) >= 0 ? '+' : ''}${s.variance_kg})`
                          : '—'}
                      </td>
                      <td className="px-3 py-2 font-semibold text-xs">{s.status}</td>
                      <td className="px-3 py-2">
                        {s.status === 'PLANNED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const val = window.prompt('Actual Raw Rice Output (kg):', String(s.planned_output_kg));
                              if (val === null) return;
                              try {
                                await HrPlanningAPI.completeSchedule(s.id, { actual_output_kg: Number(val) });
                                addToast(`${s.schedule_code} completed`, 'success');
                                await loadAll();
                              } catch (err: any) {
                                addToast(err.response?.data?.message || 'Failed to complete schedule', 'error');
                              }
                            }}
                            className="px-2 py-1 text-xs bg-emerald-600 text-white rounded hover:bg-emerald-700"
                          >
                            Record Actual
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {schedules.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-3 py-4 text-center text-gray-500">
                        No production schedules created yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'attendance' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await HrPlanningAPI.recordAttendance({
                    mill_id: attForm.mill_id || undefined,
                    employee_id: attForm.employee_id,
                    attendance_date: attForm.attendance_date,
                    shift_name: attForm.shift_name,
                    status: attForm.status,
                    regular_hours: Number(attForm.regular_hours),
                    overtime_hours: Number(attForm.overtime_hours),
                  });
                  addToast('Attendance recorded', 'success');
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to record attendance', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <select
                required
                value={attForm.employee_id}
                onChange={(e) => setAttForm((p) => ({ ...p, employee_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Employee *</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.employee_code || emp.id.slice(0, 6)} — {emp.first_name} {emp.last_name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={attForm.attendance_date}
                onChange={(e) => setAttForm((p) => ({ ...p, attendance_date: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              />
              <select
                value={attForm.status}
                onChange={(e) => setAttForm((p) => ({ ...p, status: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="PRESENT">Present</option>
                <option value="HALF_DAY">Half Day</option>
                <option value="ABSENT">Absent</option>
                <option value="LEAVE">Leave</option>
              </select>
              <input
                type="number"
                step="0.5"
                value={attForm.regular_hours}
                onChange={(e) => setAttForm((p) => ({ ...p, regular_hours: e.target.value }))}
                placeholder="Reg Hrs"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.5"
                value={attForm.overtime_hours}
                onChange={(e) => setAttForm((p) => ({ ...p, overtime_hours: e.target.value }))}
                placeholder="OT Hrs"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Record Attendance
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4">
              <ul className="divide-y text-sm">
                {attendance.map((a) => (
                  <li key={a.id} className="py-2 flex justify-between">
                    <span>
                      <strong>{String(a.attendance_date).slice(0, 10)}</strong> · Emp {a.employee_id.slice(0, 8)} ·{' '}
                      {a.shift_name}
                    </span>
                    <span>
                      {a.status} · {a.regular_hours}h reg / {a.overtime_hours}h OT
                    </span>
                  </li>
                ))}
                {attendance.length === 0 && (
                  <li className="py-4 text-gray-500">No attendance entries logged yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}

        {tab === 'leaves' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await HrPlanningAPI.createLeave({
                    employee_id: leaveForm.employee_id,
                    leave_type: leaveForm.leave_type,
                    start_date: leaveForm.start_date,
                    end_date: leaveForm.end_date,
                    days_requested: Number(leaveForm.days_requested),
                    reason: leaveForm.reason || undefined,
                  });
                  addToast('Leave request submitted (pending SoD approval)', 'success');
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to submit leave', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <select
                required
                value={leaveForm.employee_id}
                onChange={(e) => setLeaveForm((p) => ({ ...p, employee_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Employee *</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.first_name} {emp.last_name}
                  </option>
                ))}
              </select>
              <select
                value={leaveForm.leave_type}
                onChange={(e) => setLeaveForm((p) => ({ ...p, leave_type: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="ANNUAL">Annual</option>
                <option value="CASUAL">Casual</option>
                <option value="MEDICAL">Medical</option>
                <option value="NO_PAY">No Pay</option>
              </select>
              <input
                type="date"
                required
                value={leaveForm.start_date}
                onChange={(e) => setLeaveForm((p) => ({ ...p, start_date: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="date"
                required
                value={leaveForm.end_date}
                onChange={(e) => setLeaveForm((p) => ({ ...p, end_date: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.5"
                required
                value={leaveForm.days_requested}
                onChange={(e) => setLeaveForm((p) => ({ ...p, days_requested: e.target.value }))}
                placeholder="Days *"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Submit Leave
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4">
              <ul className="divide-y text-sm">
                {leaves.map((l) => (
                  <li key={l.id} className="py-2 flex items-center justify-between">
                    <span>
                      <strong>{l.leave_type}</strong> · {String(l.start_date).slice(0, 10)} →{' '}
                      {String(l.end_date).slice(0, 10)} ({l.days_requested} days)
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{l.status}</span>
                      {l.status === 'PENDING_APPROVAL' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await HrPlanningAPI.approveLeave(l.id);
                              addToast('Leave approved', 'success');
                              await loadAll();
                            } catch (err: any) {
                              addToast(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-emerald-600 text-white rounded"
                        >
                          Approve
                        </button>
                      )}
                    </span>
                  </li>
                ))}
                {leaves.length === 0 && (
                  <li className="py-4 text-gray-500">No leave requests submitted yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}

        {tab === 'payroll' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await HrPlanningAPI.createPayroll({
                    mill_id: payForm.mill_id || undefined,
                    pay_period: payForm.pay_period,
                    employee_id: payForm.employee_id,
                    basic_salary_lkr: Number(payForm.basic_salary_lkr),
                    overtime_pay_lkr: Number(payForm.overtime_pay_lkr),
                    allowances_lkr: Number(payForm.allowances_lkr),
                    advance_deduction_lkr: Number(payForm.advance_deduction_lkr),
                    loan_deduction_lkr: Number(payForm.loan_deduction_lkr),
                  });
                  addToast('Payroll run created (pending SoD approval)', 'success');
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to create payroll run', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <input
                type="month"
                required
                value={payForm.pay_period}
                onChange={(e) => setPayForm((p) => ({ ...p, pay_period: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              />
              <select
                required
                value={payForm.employee_id}
                onChange={(e) => setPayForm((p) => ({ ...p, employee_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Employee *</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.first_name} {emp.last_name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                value={payForm.basic_salary_lkr}
                onChange={(e) => setPayForm((p) => ({ ...p, basic_salary_lkr: e.target.value }))}
                placeholder="Basic LKR *"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                value={payForm.overtime_pay_lkr}
                onChange={(e) => setPayForm((p) => ({ ...p, overtime_pay_lkr: e.target.value }))}
                placeholder="OT Pay LKR"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                value={payForm.advance_deduction_lkr}
                onChange={(e) => setPayForm((p) => ({ ...p, advance_deduction_lkr: e.target.value }))}
                placeholder="Advance Ded."
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Generate Payroll
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4">
              <ul className="divide-y text-sm">
                {payroll.map((p) => (
                  <li key={p.id} className="py-2 flex items-center justify-between">
                    <span>
                      <strong className="font-mono text-xs text-indigo-700 mr-2">{p.payroll_code}</strong>
                      {p.pay_period} · Net: <strong>LKR {Number(p.net_pay_lkr).toLocaleString()}</strong>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{p.status}</span>
                      {p.status === 'PENDING_APPROVAL' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await HrPlanningAPI.approvePayroll(p.id);
                              addToast(`${p.payroll_code} approved`, 'success');
                              await loadAll();
                            } catch (err: any) {
                              addToast(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-emerald-600 text-white rounded"
                        >
                          Approve
                        </button>
                      )}
                      {p.status === 'APPROVED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await HrPlanningAPI.markPayrollPaid(p.id);
                              addToast(`${p.payroll_code} marked PAID`, 'success');
                              await loadAll();
                            } catch (err: any) {
                              addToast(err.response?.data?.message || 'Failed to mark paid', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-indigo-600 text-white rounded"
                        >
                          Mark Paid
                        </button>
                      )}
                    </span>
                  </li>
                ))}
                {payroll.length === 0 && (
                  <li className="py-4 text-gray-500">No payroll runs created yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}
      </div>
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map((t) => (
          <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    </MainLayout>
  );
}
