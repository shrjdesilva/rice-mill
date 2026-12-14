import { useCallback, useEffect, useMemo, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { DashboardAPI } from '../services/endpoints';

interface SystemOverview {
  system: {
    companies: { total: number; active: number };
    mills: { total: number; active: number };
    users: { total: number; active: number };
    employees: { total: number; active: number };
    roles: { total: number; active: number };
    activePermissions: number;
    pendingApprovals: number;
    database: string;
  };
  recentAuditEvents: Array<{
    id: string;
    action: string;
    entity_type: string;
    timestamp: string | null;
    actor_email: string | null;
  }>;
  unavailableCapabilities: Array<{ name: string; status: string }>;
}

interface AdminUser {
  id: string;
  email: string;
  company_id: string;
  company_name: string;
  is_active: boolean;
}

interface AdminMill {
  id: string;
  name: string;
  company_id: string;
  company_name: string;
  status: string;
}

interface AdminRole {
  id: string;
  name: string;
  company_id: string;
  company_name: string;
  status: string;
}

interface MillAccess {
  id: string;
  email: string;
  mill_name: string;
  company_name: string;
  status: 'active' | 'revoked';
  granted_at: string;
}

interface UserRoleGrant {
  id: string;
  email: string;
  role_name: string;
  company_name: string;
  status: string;
  valid_until: string | null;
}

function MetricCard({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </article>
  );
}

export default function SystemAdminDashboardPage() {
  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [mills, setMills] = useState<AdminMill[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [access, setAccess] = useState<MillAccess[]>([]);
  const [userRoles, setUserRoles] = useState<UserRoleGrant[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [selectedMillUserId, setSelectedMillUserId] = useState('');
  const [selectedMillId, setSelectedMillId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const selectedRoleOptions = useMemo(
    () => roles.filter((role) => role.company_id === users.find((user) => user.id === selectedUserId)?.company_id),
    [roles, users, selectedUserId],
  );
  const selectedMillOptions = useMemo(
    () => mills.filter((mill) => mill.company_id === users.find((user) => user.id === selectedMillUserId)?.company_id && mill.status === 'active'),
    [mills, users, selectedMillUserId],
  );

  const loadData = useCallback(async () => {
    try {
      const [overviewResponse, usersResponse, millsResponse, rolesResponse, accessResponse, userRolesResponse] =
        await Promise.all([
          DashboardAPI.getSystemOverview(),
          DashboardAPI.listAdminUsers(),
          DashboardAPI.listAdminMills(),
          DashboardAPI.listAdminRoles(),
          DashboardAPI.listMillAccess(),
          DashboardAPI.listUserRoles(),
        ]);
      setOverview(overviewResponse.data);
      setUsers(usersResponse.data);
      setMills(millsResponse.data);
      setRoles(rolesResponse.data);
      setAccess(accessResponse.data);
      setUserRoles(userRolesResponse.data);
    } catch (loadError) {
      const message =
        loadError instanceof Error ? loadError.message : 'Unable to load system administration data';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const assignRole = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedUserId || !selectedRoleId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await DashboardAPI.assignUserRole({ user_id: selectedUserId, role_id: selectedRoleId });
      setNotice('Role assigned. The user must sign in again to refresh their access.');
      setSelectedRoleId('');
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not assign role');
    } finally {
      setBusy(false);
    }
  };

  const grantMill = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedMillUserId || !selectedMillId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await DashboardAPI.grantMillAccess({
        user_id: selectedMillUserId,
        mill_id: selectedMillId,
      });
      setNotice('Mill access granted. The user must sign in again to refresh their access.');
      setSelectedMillId('');
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not grant mill access');
    } finally {
      setBusy(false);
    }
  };

  const revokeMill = async (grantId: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await DashboardAPI.revokeMillAccess(grantId);
      setNotice('Mill access revoked.');
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not revoke mill access');
    } finally {
      setBusy(false);
    }
  };

  const revokeRole = async (assignmentId: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await DashboardAPI.revokeUserRole(assignmentId);
      setNotice('User role revoked.');
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not revoke user role');
    } finally {
      setBusy(false);
    }
  };

  const seedPermissions = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await DashboardAPI.seedPermissions();
      setNotice('Standard permissions are available. No role grants were changed.');
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not seed permissions');
    } finally {
      setBusy(false);
    }
  };

  const system = overview?.system;

  return (
    <MainLayout title="System Administration">
      <div className="space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-indigo-700">Platform overview</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900">System Administration</h2>
            <p className="mt-1 text-sm text-slate-600">Live counts and explicit access management across the system.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              void loadData();
            }}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void seedPermissions()}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-50"
          >
            Initialize permission catalog
          </button>
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

        {loading && !overview ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-slate-600">Loading verified system data…</div>
        ) : system ? (
          <>
            <section aria-label="System metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Companies" value={system.companies.total} detail={`${system.companies.active} active`} />
              <MetricCard label="Mills" value={system.mills.total} detail={`${system.mills.active} active`} />
              <MetricCard label="Users" value={system.users.total} detail={`${system.users.active} active`} />
              <MetricCard label="Employees" value={system.employees.total} detail={`${system.employees.active} active`} />
              <MetricCard label="Active roles" value={system.roles.active} detail={`${system.roles.total} total`} />
              <MetricCard label="Active permissions" value={system.activePermissions} />
              <MetricCard label="Pending approvals" value={system.pendingApprovals} />
              <MetricCard label="Database" value={system.database === 'connected' ? 'Connected' : system.database} />
            </section>

            <section className="grid gap-6 xl:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900">Assign a user role</h3>
                <p className="mt-1 text-sm text-slate-600">Only roles from the selected user’s company can be assigned.</p>
                <form onSubmit={assignRole} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">
                    User
                    <select
                      value={selectedUserId}
                      onChange={(event) => {
                        setSelectedUserId(event.target.value);
                        setSelectedRoleId('');
                      }}
                      required
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    >
                      <option value="">Select a user</option>
                      {users.filter((user) => user.is_active).map((user) => (
                        <option key={user.id} value={user.id}>{user.email} · {user.company_name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    Role
                    <select
                      value={selectedRoleId}
                      onChange={(event) => setSelectedRoleId(event.target.value)}
                      required
                      disabled={!selectedUserId}
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-100"
                    >
                      <option value="">Select a role</option>
                      {selectedRoleOptions.map((role) => (
                        <option key={role.id} value={role.id}>{role.name}</option>
                      ))}
                    </select>
                  </label>
                  <button disabled={busy || !selectedRoleId} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">
                    Assign role
                  </button>
                </form>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900">Grant mill access</h3>
                <p className="mt-1 text-sm text-slate-600">Mill grants are explicit and limited to the user’s company.</p>
                <form onSubmit={grantMill} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">
                    User
                    <select
                      value={selectedMillUserId}
                      onChange={(event) => {
                        setSelectedMillUserId(event.target.value);
                        setSelectedMillId('');
                      }}
                      required
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    >
                      <option value="">Select a user</option>
                      {users.filter((user) => user.is_active).map((user) => (
                        <option key={user.id} value={user.id}>{user.email} · {user.company_name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    Active mill
                    <select
                      value={selectedMillId}
                      onChange={(event) => setSelectedMillId(event.target.value)}
                      required
                      disabled={!selectedMillUserId}
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-100"
                    >
                      <option value="">Select a mill</option>
                      {selectedMillOptions.map((mill) => (
                        <option key={mill.id} value={mill.id}>{mill.name}</option>
                      ))}
                    </select>
                  </label>
                  <button disabled={busy || !selectedMillId} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">
                    Grant access
                  </button>
                </form>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">Assigned user roles</h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr><th className="px-3 py-3">User</th><th className="px-3 py-3">Company</th><th className="px-3 py-3">Role</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {userRoles.map((grant) => (
                      <tr key={grant.id}>
                        <td className="px-3 py-3">{grant.email}</td>
                        <td className="px-3 py-3">{grant.company_name}</td>
                        <td className="px-3 py-3">{grant.role_name}</td>
                        <td className="px-3 py-3 capitalize">{grant.status}</td>
                        <td className="px-3 py-3">
                          {(grant.status === 'active' || grant.status === 'temporary_delegated') && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                if (window.confirm(`Revoke ${grant.role_name} from ${grant.email}?`)) {
                                  void revokeRole(grant.id);
                                }
                              }}
                              className="font-medium text-red-700 hover:text-red-900 disabled:opacity-50"
                            >
                              Revoke
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {userRoles.length === 0 && <tr><td className="px-3 py-6 text-slate-500" colSpan={5}>No active user-role assignments.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">User-to-mill grants</h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr><th className="px-3 py-3">User</th><th className="px-3 py-3">Company</th><th className="px-3 py-3">Mill</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {access.map((grant) => (
                      <tr key={grant.id}>
                        <td className="px-3 py-3">{grant.email}</td>
                        <td className="px-3 py-3">{grant.company_name}</td>
                        <td className="px-3 py-3">{grant.mill_name}</td>
                        <td className="px-3 py-3 capitalize">{grant.status}</td>
                        <td className="px-3 py-3">
                          {grant.status === 'active' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                if (window.confirm(`Revoke ${grant.email}'s access to ${grant.mill_name}?`)) {
                                  void revokeMill(grant.id);
                                }
                              }}
                              className="font-medium text-red-700 hover:text-red-900 disabled:opacity-50"
                            >
                              Revoke
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {access.length === 0 && <tr><td className="px-3 py-6 text-slate-500" colSpan={5}>No mill access grants have been configured.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900">Recent audit activity</h3>
                {overview.recentAuditEvents.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">No audit activity has been recorded.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {overview.recentAuditEvents.map((event) => (
                      <li key={event.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                        <span className="font-medium text-slate-800">{event.action} · {event.entity_type}</span>
                        <span className="text-slate-500">{event.actor_email || 'System'} · {event.timestamp ? new Date(event.timestamp).toLocaleString() : 'Time unavailable'}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900">Capabilities not configured</h3>
                <ul className="mt-3 space-y-3">
                  {overview.unavailableCapabilities.map((capability) => (
                    <li key={capability.name} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 text-sm last:border-0">
                      <span className="text-slate-700">{capability.name}</span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">Not configured</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </>
        ) : null}
      </div>
    </MainLayout>
  );
}
