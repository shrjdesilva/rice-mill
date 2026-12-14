import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Toast, useToast } from '../components/Toast';
import { useAuthStore } from '../hooks/useAuthStore';
import { EmployeesAPI, M02MillBranchAPI } from '../services/endpoints';

type Tab = 'mills' | 'branches' | 'hierarchy' | 'assignments' | 'transfers';

export default function MillsPage() {
  const { user } = useAuthStore();
  const { toasts, addToast, removeToast } = useToast();
  const [tab, setTab] = useState<Tab>('mills');

  const [dash, setDash] = useState<any>(null);
  const [hierarchy, setHierarchy] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedMillId, setSelectedMillId] = useState<string | null>(null);
  const [millProfile, setMillProfile] = useState<any>(null);

  const [millForm, setMillForm] = useState({
    name: '',
    mill_type: 'COMMERCIAL_MILL',
    address: '',
    phone: '',
    manager_name: '',
  });

  const [branchForm, setBranchForm] = useState({
    mill_id: '',
    name: '',
    branch_type: 'HEAD_OFFICE',
    address: '',
    phone: '',
    manager_name: '',
  });

  const [capForm, setCapForm] = useState({
    category: 'MILLING',
    capacity_value: '',
    unit: 'MT',
    time_basis: 'PER_DAY',
  });

  const [assignForm, setAssignForm] = useState({
    employee_id: '',
    mill_id: '',
    assignment_type: 'PRIMARY',
    start_date: '2026-12-15',
    end_date: '',
    reporting_manager_name: '',
  });

  const [trfForm, setTrfForm] = useState({
    transfer_type: 'INTER_MILL',
    source_mill_id: '',
    dest_mill_id: '',
    item_description: '',
    ownership_type: 'COMPANY_OWNED',
    quantity_kg: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [dRes, hRes, eRes] = await Promise.all([
        M02MillBranchAPI.getDashboard().catch(() => ({ data: null })),
        M02MillBranchAPI.getHierarchy().catch(() => ({ data: null })),
        EmployeesAPI.listEmployees(1, 100).catch(() => ({ data: [] })),
      ]);
      setDash(dRes.data);
      setHierarchy(hRes.data);
      setEmployees(Array.isArray(eRes.data) ? eRes.data : eRes.data?.data ?? []);
      const millsList = dRes.data?.mills ?? [];
      if (!selectedMillId && millsList.length > 0) {
        setSelectedMillId(millsList[0].id);
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load M02 data', 'error');
    }
  }, [selectedMillId, addToast]);

  const loadMillProfile = useCallback(
    async (millId: string) => {
      try {
        const res = await M02MillBranchAPI.getMillProfile(millId);
        setMillProfile(res.data);
      } catch (err: any) {
        addToast(err.response?.data?.message || 'Failed to load mill profile', 'error');
      }
    },
    [addToast],
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (selectedMillId) {
      void loadMillProfile(selectedMillId);
    }
  }, [selectedMillId, loadMillProfile]);

  const mills = dash?.mills ?? [];
  const branches = dash?.branches ?? [];
  const transfers = dash?.recent_transfers ?? [];

  return (
    <MainLayout title="M02 – Mill & Branch Management">
      <div className="space-y-6">
        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            ['Total Mills', dash?.summary?.total_mills ?? 0, 'border-l-emerald-700'],
            ['Active Mills', dash?.summary?.active_mills ?? 0, 'border-l-emerald-500'],
            ['Branches & HQ', dash?.summary?.total_branches ?? 0, 'border-l-amber-500'],
            ['Active Shutdowns', dash?.summary?.active_shutdowns ?? 0, 'border-l-red-500'],
            ['In-Transit Transfers', dash?.summary?.in_transit_transfers ?? 0, 'border-l-teal-700'],
          ].map(([label, val, border]) => (
            <div
              key={String(label)}
              className={`bg-white rounded-xl border border-stone-200 p-4 shadow-xs border-l-4 ${border}`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                {label}
              </div>
              <div className="mt-1 text-2xl font-extrabold text-stone-900 tabular-nums">{val}</div>
            </div>
          ))}
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2 bg-white rounded-xl border border-stone-200 p-3 shadow-xs">
          {(
            [
              ['mills', `Mills & Profiles (${mills.length})`],
              ['branches', `Branches & Head Office (${branches.length})`],
              ['hierarchy', 'Location Hierarchy'],
              ['assignments', 'Employee Assignments'],
              ['transfers', `Inter-Mill Transfers (${transfers.length})`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                tab === k
                  ? 'bg-emerald-800 text-amber-50'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: Mills & Profiles */}
        {tab === 'mills' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await M02MillBranchAPI.registerMill({
                    ...millForm,
                    company_id: user?.company_id,
                  });
                  addToast(`Registered mill ${res.data?.mill_code} (DRAFT)`, 'success');
                  setMillForm({ name: '', mill_type: 'COMMERCIAL_MILL', address: '', phone: '', manager_name: '' });
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to register mill', 'error');
                }
              }}
              className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs grid grid-cols-1 md:grid-cols-5 gap-2"
            >
              <input
                required
                value={millForm.name}
                onChange={(e) => setMillForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Mill Name *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                value={millForm.mill_type}
                onChange={(e) => setMillForm((p) => ({ ...p, mill_type: e.target.value }))}
                placeholder="Mill Type (e.g. COMMERCIAL_MILL)"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                value={millForm.address}
                onChange={(e) => setMillForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="Address"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                value={millForm.manager_name}
                onChange={(e) => setMillForm((p) => ({ ...p, manager_name: e.target.value }))}
                placeholder="Mill Manager"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold"
              >
                + Register Mill
              </button>
            </form>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-4 bg-white rounded-xl border border-stone-200 p-4 shadow-xs divide-y">
                {mills.map((m: any) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMillId(m.id)}
                    className={`w-full text-left p-3 rounded-lg transition ${
                      m.id === selectedMillId ? 'bg-emerald-50 border border-emerald-200' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-xs font-bold text-emerald-800">
                        {m.mill_code || 'MIL'}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-100">
                        {m.status}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-stone-900 mt-1">{m.name}</div>
                    <div className="text-xs text-stone-500">{m.mill_type} · {m.address || '—'}</div>
                  </button>
                ))}
              </div>

              <div className="xl:col-span-8 bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-5">
                {millProfile ? (
                  <>
                    <div className="flex flex-wrap justify-between items-start gap-2 pb-3 border-b">
                      <div>
                        <h3 className="text-lg font-bold text-stone-900">
                          {millProfile.mill.mill_code} · {millProfile.mill.name}
                        </h3>
                        <p className="text-xs text-stone-500">
                          Status: <strong>{millProfile.mill.status}</strong> · Manager:{' '}
                          {millProfile.mill.manager_name || 'Unassigned'}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {millProfile.mill.status.toUpperCase() === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await M02MillBranchAPI.approveMill(millProfile.mill.id);
                                addToast('Mill approved & activated', 'success');
                                await loadAll();
                                await loadMillProfile(millProfile.mill.id);
                              } catch (err: any) {
                                addToast(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                              }
                            }}
                            className="px-2.5 py-1.5 text-xs bg-emerald-700 text-white rounded-lg font-semibold"
                          >
                            Approve (SoD)
                          </button>
                        )}
                        {millProfile.mill.status.toUpperCase() === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const reason = window.prompt('Maintenance shutdown reason:');
                              if (!reason) return;
                              try {
                                await M02MillBranchAPI.recordShutdown(millProfile.mill.id, {
                                  shutdown_type: 'MAINTENANCE_SHUTDOWN',
                                  reason,
                                  start_date: new Date().toISOString().slice(0, 10),
                                  responsible_person: millProfile.mill.manager_name || 'Mill Manager',
                                });
                                addToast('Shutdown recorded', 'success');
                                await loadAll();
                                await loadMillProfile(millProfile.mill.id);
                              } catch (err: any) {
                                addToast(err.response?.data?.message || 'Shutdown failed', 'error');
                              }
                            }}
                            className="px-2.5 py-1.5 text-xs bg-amber-600 text-white rounded-lg font-semibold"
                          >
                            Record Shutdown
                          </button>
                        )}
                        {millProfile.mill.status.toUpperCase() !== 'ACTIVE' &&
                          millProfile.mill.status.toUpperCase() !== 'DRAFT' &&
                          millProfile.mill.status.toUpperCase() !== 'PERMANENTLY_CLOSED' && (
                            <button
                              type="button"
                              onClick={async () => {
                                const reason = window.prompt('Reopening confirmation note:', 'Maintenance completed');
                                if (!reason) return;
                                try {
                                  await M02MillBranchAPI.reopenMill(millProfile.mill.id, reason);
                                  addToast('Mill reopened', 'success');
                                  await loadAll();
                                  await loadMillProfile(millProfile.mill.id);
                                } catch (err: any) {
                                  addToast(err.response?.data?.message || 'Reopen failed', 'error');
                                }
                              }}
                              className="px-2.5 py-1.5 text-xs bg-emerald-700 text-white rounded-lg font-semibold"
                            >
                              Reopen Mill
                            </button>
                          )}
                      </div>
                    </div>

                    {/* Capacity Config */}
                    <div className="space-y-2">
                      <h4 className="font-bold text-xs uppercase text-stone-500">
                        Mill Capacities ({millProfile.capacities.length})
                      </h4>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          try {
                            await M02MillBranchAPI.addCapacity(millProfile.mill.id, {
                              ...capForm,
                              capacity_value: Number(capForm.capacity_value),
                            });
                            addToast('Capacity added', 'success');
                            setCapForm((p) => ({ ...p, capacity_value: '' }));
                            await loadMillProfile(millProfile.mill.id);
                          } catch (err: any) {
                            addToast(err.response?.data?.message || 'Failed to add capacity', 'error');
                          }
                        }}
                        className="grid grid-cols-2 md:grid-cols-5 gap-2"
                      >
                        <select
                          value={capForm.category}
                          onChange={(e) => setCapForm((p) => ({ ...p, category: e.target.value }))}
                          className="px-2 py-1.5 border rounded text-xs"
                        >
                          <option value="PADDY_STORAGE">Paddy Storage</option>
                          <option value="FINISHED_RICE_STORAGE">Finished Rice Storage</option>
                          <option value="DRYING">Drying</option>
                          <option value="MILLING">Milling</option>
                          <option value="PACKAGING">Packaging</option>
                        </select>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={capForm.capacity_value}
                          onChange={(e) => setCapForm((p) => ({ ...p, capacity_value: e.target.value }))}
                          placeholder="Value *"
                          className="px-2 py-1.5 border rounded text-xs"
                        />
                        <select
                          value={capForm.unit}
                          onChange={(e) => setCapForm((p) => ({ ...p, unit: e.target.value }))}
                          className="px-2 py-1.5 border rounded text-xs"
                        >
                          <option value="MT">MT</option>
                          <option value="KG">KG</option>
                          <option value="BAGS">BAGS</option>
                        </select>
                        <select
                          value={capForm.time_basis}
                          onChange={(e) => setCapForm((p) => ({ ...p, time_basis: e.target.value }))}
                          className="px-2 py-1.5 border rounded text-xs"
                        >
                          <option value="PER_DAY">Per Day</option>
                          <option value="PER_HOUR">Per Hour</option>
                          <option value="PER_SHIFT">Per Shift</option>
                          <option value="TOTAL">Total Storage</option>
                        </select>
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-emerald-700 text-white rounded text-xs font-semibold"
                        >
                          + Add Capacity
                        </button>
                      </form>
                      <div className="flex flex-wrap gap-2">
                        {millProfile.capacities.map((c: any) => (
                          <span
                            key={c.id}
                            className="px-2.5 py-1 rounded-lg bg-[#f7f6f0] border text-xs font-medium"
                          >
                            {c.category}: <strong>{c.capacity_value} {c.unit}</strong> ({c.time_basis})
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Mill Departments */}
                    <div className="space-y-2 pt-2 border-t">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-xs uppercase text-stone-500">
                          Mill Departments ({millProfile.departments.length})
                        </h4>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await M02MillBranchAPI.seedDepartments(millProfile.mill.id);
                              addToast('Seeded 14 Sri Lankan rice mill departments', 'success');
                              await loadMillProfile(millProfile.mill.id);
                            } catch (err: any) {
                              addToast(err.response?.data?.message || 'Seed failed', 'error');
                            }
                          }}
                          className="px-2.5 py-1 text-xs bg-amber-500 hover:bg-amber-600 text-white rounded font-semibold"
                        >
                          + Seed 14 Standard Departments
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {millProfile.departments.map((d: any) => (
                          <span
                            key={d.id}
                            className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900"
                          >
                            {d.department_code} · {d.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-stone-500 py-8 text-center">Select a mill to inspect its profile.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Branches & Head Office */}
        {tab === 'branches' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await M02MillBranchAPI.registerBranch({
                    ...branchForm,
                    company_id: user?.company_id,
                  });
                  addToast('Branch registered', 'success');
                  setBranchForm((p) => ({ ...p, name: '', address: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to register branch', 'error');
                }
              }}
              className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs grid grid-cols-1 md:grid-cols-5 gap-2"
            >
              <select
                required
                value={branchForm.mill_id}
                onChange={(e) => setBranchForm((p) => ({ ...p, mill_id: e.target.value }))}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Servicing Mill *</option>
                {mills.map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={branchForm.name}
                onChange={(e) => setBranchForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Branch / Head Office Name *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                required
                value={branchForm.branch_type}
                onChange={(e) => setBranchForm((p) => ({ ...p, branch_type: e.target.value }))}
                placeholder="Type (HEAD_OFFICE, SALES_BRANCH...)"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                value={branchForm.address}
                onChange={(e) => setBranchForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="Address"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
              >
                + Register Branch
              </button>
            </form>

            <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
              <ul className="divide-y text-sm">
                {branches.map((b: any) => (
                  <li key={b.id} className="py-2.5 flex justify-between">
                    <span>
                      <strong className="font-mono text-xs text-emerald-800 mr-2">
                        {b.branch_code || 'BRN'}
                      </strong>
                      {b.name} · <span className="text-xs font-semibold text-amber-800">{b.branch_type}</span>
                    </span>
                    <span className="text-xs text-stone-500">{b.address || '—'} · {b.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 3: Company Location Hierarchy */}
        {tab === 'hierarchy' && hierarchy && (
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="font-bold text-base text-emerald-900">
              🏛️ {hierarchy.company.company_code} — {hierarchy.company.name}
            </div>
            <div className="pl-5 space-y-3 border-l-2 border-emerald-200">
              {hierarchy.mills.map((m: any) => (
                <div key={m.id} className="space-y-2">
                  <div className="font-semibold text-sm text-stone-900">
                    🏭 {m.mill_code} · {m.name} ({m.status})
                  </div>
                  <div className="pl-5 space-y-1.5 border-l-2 border-amber-200">
                    {m.branches.map((b: any) => (
                      <div key={b.id} className="text-xs text-stone-700">
                        🏢 <strong>{b.branch_code}</strong> · {b.name} ({b.branch_type}) —{' '}
                        {b.warehouses.length} warehouse(s)
                      </div>
                    ))}
                    {m.branches.length === 0 && (
                      <div className="text-xs text-stone-400">No branches linked to this mill.</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: Employee Workplace Assignments */}
        {tab === 'assignments' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await M02MillBranchAPI.createAssignment({
                  ...assignForm,
                  end_date: assignForm.end_date || undefined,
                });
                addToast('Employee workplace assignment recorded (historical transactions preserved)', 'success');
              } catch (err: any) {
                addToast(err.response?.data?.message || 'Assignment failed', 'error');
              }
            }}
            className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            <select
              required
              value={assignForm.employee_id}
              onChange={(e) => setAssignForm((p) => ({ ...p, employee_id: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="">Select Employee *</option>
              {employees.map((e: any) => (
                <option key={e.id} value={e.id}>
                  {e.first_name} {e.last_name}
                </option>
              ))}
            </select>
            <select
              required
              value={assignForm.mill_id}
              onChange={(e) => setAssignForm((p) => ({ ...p, mill_id: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="">Assigned Mill *</option>
              {mills.map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select
              value={assignForm.assignment_type}
              onChange={(e) => setAssignForm((p) => ({ ...p, assignment_type: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="PRIMARY">Primary Workplace</option>
              <option value="AUTHORIZED">Additional Authorized Workplace</option>
              <option value="TEMPORARY">Temporary Assignment</option>
              <option value="TRANSFER">Permanent Transfer</option>
            </select>
            <input
              type="date"
              required
              value={assignForm.start_date}
              onChange={(e) => setAssignForm((p) => ({ ...p, start_date: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            />
            <input
              type="date"
              value={assignForm.end_date}
              onChange={(e) => setAssignForm((p) => ({ ...p, end_date: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
            >
              + Assign Workplace
            </button>
          </form>
        )}

        {/* TAB 5: Inter-Mill Transfers */}
        {tab === 'transfers' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await M02MillBranchAPI.createTransfer({
                    ...trfForm,
                    dest_mill_id: trfForm.dest_mill_id || undefined,
                    quantity_kg: Number(trfForm.quantity_kg),
                  });
                  addToast('Transfer request created (pending SoD approval)', 'success');
                  setTrfForm((p) => ({ ...p, item_description: '', quantity_kg: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Transfer creation failed', 'error');
                }
              }}
              className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <select
                value={trfForm.transfer_type}
                onChange={(e) => setTrfForm((p) => ({ ...p, transfer_type: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="INTER_MILL">Inter-Mill</option>
                <option value="MILL_TO_BRANCH">Mill to Branch</option>
                <option value="BRANCH_RETURN">Branch Return</option>
              </select>
              <select
                required
                value={trfForm.source_mill_id}
                onChange={(e) => setTrfForm((p) => ({ ...p, source_mill_id: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="">Source Mill *</option>
                {mills.map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                value={trfForm.dest_mill_id}
                onChange={(e) => setTrfForm((p) => ({ ...p, dest_mill_id: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="">Dest Mill</option>
                {mills.map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={trfForm.item_description}
                onChange={(e) => setTrfForm((p) => ({ ...p, item_description: e.target.value }))}
                placeholder="Item *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <input
                type="number"
                step="0.01"
                required
                value={trfForm.quantity_kg}
                onChange={(e) => setTrfForm((p) => ({ ...p, quantity_kg: e.target.value }))}
                placeholder="Qty kg *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
              >
                + Request Transfer
              </button>
            </form>

            <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
              <ul className="divide-y text-sm">
                {transfers.map((t: any) => (
                  <li key={t.id} className="py-2 flex items-center justify-between">
                    <span>
                      <strong className="font-mono text-xs text-emerald-800 mr-2">
                        {t.transfer_code}
                      </strong>
                      {t.transfer_type} · {t.item_description} ({t.quantity_kg} kg)
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{t.status}</span>
                      {t.status === 'PENDING_APPROVAL' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await M02MillBranchAPI.approveTransfer(t.id);
                              addToast(`${t.transfer_code} approved (IN_TRANSIT)`, 'success');
                              await loadAll();
                            } catch (err: any) {
                              addToast(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-emerald-700 text-white rounded"
                        >
                          Approve
                        </button>
                      )}
                      {t.status === 'IN_TRANSIT' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const rec = window.prompt('Received Quantity (kg):', String(t.quantity_kg));
                            if (rec === null) return;
                            try {
                              await M02MillBranchAPI.receiveTransfer(t.id, { received_kg: Number(rec) });
                              addToast(`${t.transfer_code} received`, 'success');
                              await loadAll();
                            } catch (err: any) {
                              addToast(err.response?.data?.message || 'Receive failed', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-amber-600 text-white rounded"
                        >
                          Receive
                        </button>
                      )}
                    </span>
                  </li>
                ))}
                {transfers.length === 0 && (
                  <li className="py-4 text-stone-500 text-xs">No inter-mill transfers recorded yet.</li>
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
