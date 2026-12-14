import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { Toast, useToast } from '../components/Toast';
import { DashboardAPI, RolesAPI } from '../services/endpoints';

export default function UserAccessManagementPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [tab, setTab] = useUrlTab(
    ['users', 'login_history', 'access_reviews', 'delegation'] as const,
    'users',
  );

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [userRoles, setUserRoles] = useState<any[]>([]);
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [accessReviews, setAccessReviews] = useState<any[]>([]);

  const [userForm, setUserForm] = useState({ email: '', password: '' });
  const [delForm, setDelForm] = useState({ user_id: '', role_id: '', valid_until: '' });
  const [revForm, setRevForm] = useState({
    target_user_id: '',
    review_period: '2026-Q4',
    decision: 'CERTIFIED',
    notes: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [uRes, rRes, urRes, lhRes, arRes] = await Promise.all([
        DashboardAPI.listAdminUsers().catch(() => ({ data: [] })),
        DashboardAPI.listAdminRoles().catch(() => ({ data: [] })),
        DashboardAPI.listUserRoles().catch(() => ({ data: [] })),
        DashboardAPI.listLoginHistory().catch(() => ({ data: [] })),
        DashboardAPI.listAccessReviews().catch(() => ({ data: [] })),
      ]);
      setUsers(Array.isArray(uRes.data) ? uRes.data : []);
      setRoles(Array.isArray(rRes.data) ? rRes.data : []);
      setUserRoles(Array.isArray(urRes.data) ? urRes.data : []);
      setLoginHistory(Array.isArray(lhRes.data) ? lhRes.data : []);
      setAccessReviews(Array.isArray(arRes.data) ? arRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load user access data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <MainLayout title="M05 – User & Authentication Management">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-stone-900">
              User Accounts, Sessions, Login History, Access Reviews & Delegations
            </h2>
            <p className="text-sm text-stone-600">
              Provision accounts, reset passwords, revoke active sessions, audit logins, and certify access (SoD enforced).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['users', `Users & Sessions (${users.length})`],
                ['login_history', `Login History (${loginHistory.length})`],
                ['access_reviews', `Access Reviews (${accessReviews.length})`],
                ['delegation', `Delegations (${userRoles.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold ${
                  tab === k
                    ? 'bg-emerald-800 text-amber-50'
                    : 'bg-white border border-stone-200 text-stone-700'
                }`}
              >
                {label}
              </button>
            ))}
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
              className="bg-white rounded-xl border border-stone-200 shadow-xs p-5 grid grid-cols-1 md:grid-cols-3 gap-2"
            >
              <input
                type="email"
                required
                value={userForm.email}
                onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="User Email *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                value={userForm.password}
                onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Temporary Password (min 8 chars) *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold hover:bg-emerald-800"
              >
                + Provision User Account
              </button>
            </form>

            <div className="bg-white rounded-xl border border-stone-200 shadow-xs p-4 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-stone-50 text-xs uppercase text-stone-600">
                  <tr>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Security Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {users.map((u) => {
                    const active = Boolean(u.is_active ?? u.status === 'active');
                    return (
                      <tr key={u.id} className="hover:bg-stone-50">
                        <td className="px-3 py-2 font-medium text-stone-900">{u.email}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {active ? 'ACTIVE' : 'LOCKED'}
                          </span>
                        </td>
                        <td className="px-3 py-2 space-x-1.5 whitespace-nowrap">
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
                                addToast(err.response?.data?.message || 'Status update failed', 'error');
                              }
                            }}
                            className={`px-2 py-1 text-xs rounded text-white ${
                              active ? 'bg-red-600' : 'bg-emerald-700'
                            }`}
                          >
                            {active ? 'Lock' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const pw = window.prompt(`New temporary password for ${u.email} (min 8 chars):`);
                              if (!pw || pw.length < 8) return;
                              try {
                                await DashboardAPI.resetAdminUserPassword(u.id, pw);
                                addToast(`Password reset & sessions revoked for ${u.email}`, 'success');
                              } catch (err: any) {
                                addToast(err.response?.data?.message || 'Password reset failed', 'error');
                              }
                            }}
                            className="px-2 py-1 text-xs rounded bg-amber-600 text-white"
                          >
                            Reset Password
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await DashboardAPI.revokeAdminUserSessions(u.id);
                                addToast(`Active sessions revoked for ${u.email}`, 'success');
                              } catch (err: any) {
                                addToast(err.response?.data?.message || 'Revoke failed', 'error');
                              }
                            }}
                            className="px-2 py-1 text-xs rounded bg-stone-700 text-white"
                          >
                            Revoke Sessions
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

        {tab === 'login_history' && (
          <div className="bg-white rounded-xl border border-stone-200 shadow-xs p-4 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-stone-50 text-xs uppercase text-stone-600">
                <tr>
                  <th className="px-3 py-2">Timestamp</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loginHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="px-3 py-2 text-xs text-stone-500">
                      {new Date(h.created_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 font-medium">{h.email}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          h.status === 'SUCCESS'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {h.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs text-stone-600">{h.failure_reason || 'Authenticated'}</td>
                  </tr>
                ))}
                {loginHistory.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-stone-500 text-xs">
                      No login events recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'access_reviews' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await DashboardAPI.createAccessReview(revForm);
                  addToast('User access review certified', 'success');
                  setRevForm((p) => ({ ...p, notes: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Access review blocked (SoD)', 'error');
                }
              }}
              className="bg-white rounded-xl border border-stone-200 shadow-xs p-4 grid grid-cols-1 md:grid-cols-5 gap-2"
            >
              <select
                required
                value={revForm.target_user_id}
                onChange={(e) => setRevForm((p) => ({ ...p, target_user_id: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="">Target User *</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.email}
                  </option>
                ))}
              </select>
              <input
                required
                value={revForm.review_period}
                onChange={(e) => setRevForm((p) => ({ ...p, review_period: e.target.value }))}
                placeholder="Period (2026-Q4) *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <select
                value={revForm.decision}
                onChange={(e) => setRevForm((p) => ({ ...p, decision: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="CERTIFIED">Certified</option>
                <option value="MODIFIED">Modified</option>
                <option value="REVOKE_REQUIRED">Revoke Required</option>
              </select>
              <input
                value={revForm.notes}
                onChange={(e) => setRevForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Review Notes"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
              >
                + Certify Access (SoD)
              </button>
            </form>

            <div className="bg-white rounded-xl border border-stone-200 shadow-xs p-4">
              <ul className="divide-y text-sm">
                {accessReviews.map((r) => (
                  <li key={r.id} className="py-2 flex justify-between">
                    <span>
                      <strong className="font-mono text-xs text-emerald-800 mr-2">{r.review_code}</strong>
                      {r.target_email || r.target_user_id} · {r.review_period}
                    </span>
                    <span className="text-xs font-bold text-stone-700">{r.decision}</span>
                  </li>
                ))}
                {accessReviews.length === 0 && (
                  <li className="py-4 text-stone-500 text-xs">No access reviews recorded yet.</li>
                )}
              </ul>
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
              className="bg-white rounded-xl border border-stone-200 shadow-xs p-5 grid grid-cols-1 md:grid-cols-4 gap-2"
            >
              <select
                required
                value={delForm.user_id}
                onChange={(e) => setDelForm((p) => ({ ...p, user_id: e.target.value }))}
                className="px-3 py-2 border rounded-lg text-sm"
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
                className="px-3 py-2 border rounded-lg text-sm"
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
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
              >
                + Grant Temporary Delegation
              </button>
            </form>

            <div className="bg-white rounded-xl border border-stone-200 shadow-xs p-4 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-stone-50 text-xs uppercase text-stone-600">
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
                    <tr key={ur.id}>
                      <td className="px-3 py-2">{ur.user_email || ur.user_id}</td>
                      <td className="px-3 py-2 font-medium">{ur.role_name || ur.role_id}</td>
                      <td className="px-3 py-2 text-xs font-semibold">{ur.status}</td>
                      <td className="px-3 py-2 text-xs text-stone-600">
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
                            className="px-2 py-1 text-xs bg-red-600 text-white rounded"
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
