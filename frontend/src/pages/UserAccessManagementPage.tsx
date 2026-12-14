import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { Toast, useToast } from '../components/Toast';
import { DashboardAPI, RolesAPI } from '../services/endpoints';

export default function UserAccessManagementPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [tab, setTab] = useUrlTab(['users', 'delegation'] as const, 'users');

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [userRoles, setUserRoles] = useState<any[]>([]);

  const [userForm, setUserForm] = useState({ email: '', password: '' });
  const [delForm, setDelForm] = useState({
    user_id: '',
    role_id: '',
    valid_until: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [uRes, rRes, urRes] = await Promise.all([
        DashboardAPI.listAdminUsers().catch(() => ({ data: [] })),
        DashboardAPI.listAdminRoles().catch(() => ({ data: [] })),
        DashboardAPI.listUserRoles().catch(() => ({ data: [] })),
      ]);
      setUsers(Array.isArray(uRes.data) ? uRes.data : []);
      setRoles(Array.isArray(rRes.data) ? rRes.data : []);
      setUserRoles(Array.isArray(urRes.data) ? urRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load user access data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <MainLayout title="Users & Delegated Access">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              User Provisioning, Account Lockout & Temporary Delegations (M05, M06)
            </h2>
            <p className="text-sm text-gray-600">
              Create accounts, lock/unlock user sessions, and grant time-bound delegated role authority.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('users')}
              className={`px-3 py-2 rounded text-sm font-medium ${
                tab === 'users' ? 'bg-indigo-600 text-white' : 'bg-white border text-gray-700'
              }`}
            >
              User Accounts ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('delegation')}
              className={`px-3 py-2 rounded text-sm font-medium ${
                tab === 'delegation' ? 'bg-indigo-600 text-white' : 'bg-white border text-gray-700'
              }`}
            >
              Role Assignments & Delegations ({userRoles.length})
            </button>
          </div>
        </div>

        {tab === 'users' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await DashboardAPI.createAdminUser(userForm);
                  addToast(`User ${userForm.email} created`, 'success');
                  setUserForm({ email: '', password: '' });
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to create user', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-3 gap-2"
            >
              <input
                type="email"
                required
                value={userForm.email}
                onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="User Email *"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                value={userForm.password}
                onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Temporary Password (min 8 chars) *"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Provision User Account
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">User ID</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {users.map((u) => {
                    const active = Boolean(u.is_active ?? u.status === 'active');
                    return (
                      <tr key={u.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2 font-medium text-gray-900">{u.email}</td>
                        <td className="px-3 py-2 font-mono text-xs text-gray-500">{u.id}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              active
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {active ? 'ACTIVE' : 'LOCKED / INACTIVE'}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await DashboardAPI.updateAdminUserStatus(u.id, !active);
                                addToast(
                                  `${u.email} ${active ? 'locked & sessions revoked' : 're-activated'}`,
                                  'success',
                                );
                                await loadAll();
                              } catch (err: any) {
                                addToast(
                                  err.response?.data?.message || 'Failed to update user status',
                                  'error',
                                );
                              }
                            }}
                            className={`px-2 py-1 text-xs rounded text-white ${
                              active
                                ? 'bg-red-600 hover:bg-red-700'
                                : 'bg-emerald-600 hover:bg-emerald-700'
                            }`}
                          >
                            {active ? 'Lock Account' : 'Activate Account'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'delegation' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await RolesAPI.delegateRole({
                    user_id: delForm.user_id,
                    role_id: delForm.role_id,
                    valid_until: new Date(delForm.valid_until).toISOString(),
                  });
                  addToast('Temporary delegated role granted', 'success');
                  setDelForm({ user_id: '', role_id: '', valid_until: '' });
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to delegate role', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-4 gap-2"
            >
              <select
                required
                value={delForm.user_id}
                onChange={(e) => setDelForm((p) => ({ ...p, user_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select User *</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.email}
                  </option>
                ))}
              </select>
              <select
                required
                value={delForm.role_id}
                onChange={(e) => setDelForm((p) => ({ ...p, role_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Role to Delegate *</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <input
                type="datetime-local"
                required
                value={delForm.valid_until}
                onChange={(e) => setDelForm((p) => ({ ...p, valid_until: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Grant Temporary Delegation
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2">User</th>
                    <th className="px-3 py-2">Role</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Expires At</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {userRoles.map((ur) => (
                    <tr key={ur.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2">{ur.user_email || ur.user_id}</td>
                      <td className="px-3 py-2 font-medium">{ur.role_name || ur.role_id}</td>
                      <td className="px-3 py-2 text-xs font-semibold">{ur.status}</td>
                      <td className="px-3 py-2 text-xs text-gray-600">
                        {ur.valid_until ? new Date(ur.valid_until).toLocaleString() : 'Permanent'}
                      </td>
                      <td className="px-3 py-2">
                        {(ur.status === 'active' || ur.status === 'temporary_delegated') && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                if (ur.status === 'temporary_delegated') {
                                  await RolesAPI.revokeDelegation(ur.id);
                                } else {
                                  await DashboardAPI.revokeUserRole(ur.id);
                                }
                                addToast('Role assignment revoked', 'success');
                                await loadAll();
                              } catch (err: any) {
                                addToast(err.response?.data?.message || 'Revoke failed', 'error');
                              }
                            }}
                            className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
