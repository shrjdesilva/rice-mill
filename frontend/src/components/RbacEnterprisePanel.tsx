import { useCallback, useEffect, useState } from 'react';
import { DashboardAPI, M06RbacAPI } from '../services/endpoints';

interface Props {
  permissions: Array<{ id: string; module: string; action: string }>;
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

export function RbacEnterprisePanel({ permissions, onNotify }: Props) {
  const [tab, setTab] = useState<'overrides' | 'scopes' | 'templates' | 'conflicts' | 'revoke'>('overrides');
  const [dash, setDash] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [detected, setDetected] = useState<any[]>([]);

  const [ovForm, setOvForm] = useState({
    user_id: '',
    permission_id: '',
    effect: 'DENY',
    reason: '',
  });
  const [scopeForm, setScopeForm] = useState({
    user_id: '',
    scope_type: 'SELECTED_MILL',
    scope_label: '',
  });
  const [revokeForm, setRevokeForm] = useState({ user_id: '', reason: '' });

  const loadAll = useCallback(async () => {
    const [dRes, uRes, cRes] = await Promise.all([
      M06RbacAPI.getDashboard().catch(() => ({ data: null })),
      DashboardAPI.listAdminUsers().catch(() => ({ data: [] })),
      M06RbacAPI.detectConflicts().catch(() => ({ data: [] })),
    ]);
    setDash(dRes.data);
    setUsers(Array.isArray(uRes.data) ? uRes.data : []);
    setDetected(Array.isArray(cRes.data) ? cRes.data : []);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <div className="mt-6 space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          ['Active Roles', dash?.summary?.active_roles ?? 0, 'border-l-emerald-700'],
          ['Permission Overrides', dash?.summary?.active_overrides ?? 0, 'border-l-amber-500'],
          ['Data Scopes', dash?.summary?.active_data_scopes ?? 0, 'border-l-teal-700'],
          ['Role Templates', dash?.summary?.role_templates ?? 0, 'border-l-emerald-500'],
          ['SoD Conflicts Found', detected.length, 'border-l-red-600'],
        ].map(([label, val, border]) => (
          <div
            key={String(label)}
            className={`bg-white rounded-xl border border-stone-200 p-3.5 shadow-xs border-l-4 ${border}`}
          >
            <div className="text-[11px] font-bold uppercase text-stone-500">{label}</div>
            <div className="mt-1 text-xl font-extrabold text-stone-900 tabular-nums">{val}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 bg-white rounded-xl border border-stone-200 p-3 shadow-xs">
        {(
          [
            ['overrides', `Overrides & Precedence (${dash?.overrides?.length ?? 0})`],
            ['scopes', `Data Scopes (${dash?.scopes?.length ?? 0})`],
            ['templates', `15 Role Templates (${dash?.templates?.length ?? 0})`],
            ['conflicts', `SoD Conflict Detection (${detected.length})`],
            ['revoke', 'Emergency Revoke & Audit'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              tab === k ? 'bg-emerald-800 text-amber-50' : 'bg-stone-100 text-stone-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overrides' && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
          <p className="text-xs text-stone-600">
            <strong>Resolution Policy:</strong> Explicit <code>DENY</code> always overrides role grants. Individual <code>GRANT</code> requires SoD approval.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await M06RbacAPI.createOverride(ovForm);
                onNotify(`Permission override (${ovForm.effect}) recorded`, 'success');
                setOvForm((p) => ({ ...p, reason: '' }));
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Override failed', 'error');
              }
            }}
            className="grid grid-cols-1 md:grid-cols-5 gap-2"
          >
            <select
              required
              value={ovForm.user_id}
              onChange={(e) => setOvForm((p) => ({ ...p, user_id: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="">Target User *</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email}
                </option>
              ))}
            </select>
            <select
              required
              value={ovForm.permission_id}
              onChange={(e) => setOvForm((p) => ({ ...p, permission_id: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="">Permission *</option>
              {permissions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.module}:{p.action}
                </option>
              ))}
            </select>
            <select
              value={ovForm.effect}
              onChange={(e) => setOvForm((p) => ({ ...p, effect: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="DENY">Explicit DENY (Wins Always)</option>
              <option value="GRANT">Individual GRANT (Needs SoD)</option>
            </select>
            <input
              required
              value={ovForm.reason}
              onChange={(e) => setOvForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Audit Reason *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
            >
              + Apply Override
            </button>
          </form>
          <ul className="divide-y text-sm">
            {(dash?.overrides ?? []).map((o: any) => (
              <li key={o.id} className="py-2 flex items-center justify-between">
                <span>
                  <strong className={o.effect === 'DENY' ? 'text-red-700' : 'text-emerald-800'}>
                    {o.effect}
                  </strong>{' '}
                  · {o.reason} ({o.status})
                </span>
                {o.status === 'PENDING_APPROVAL' && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await M06RbacAPI.approveOverride(o.id);
                        onNotify('Override approved', 'success');
                        await loadAll();
                      } catch (err: any) {
                        onNotify(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                      }
                    }}
                    className="px-2 py-1 text-xs bg-emerald-700 text-white rounded"
                  >
                    Approve (SoD)
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'scopes' && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await M06RbacAPI.createDataScope(scopeForm);
                onNotify('Data scope assigned', 'success');
                setScopeForm((p) => ({ ...p, scope_label: '' }));
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Failed to assign scope', 'error');
              }
            }}
            className="grid grid-cols-1 md:grid-cols-4 gap-2"
          >
            <select
              required
              value={scopeForm.user_id}
              onChange={(e) => setScopeForm((p) => ({ ...p, user_id: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="">Target User *</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email}
                </option>
              ))}
            </select>
            <select
              value={scopeForm.scope_type}
              onChange={(e) => setScopeForm((p) => ({ ...p, scope_type: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="COMPANY_WIDE">Company-Wide</option>
              <option value="SELECTED_MILL">Selected Mill</option>
              <option value="SELECTED_BRANCH">Selected Branch</option>
              <option value="SELECTED_WAREHOUSE">Selected Warehouse</option>
              <option value="ASSIGNED_TERRITORY">Assigned Territory</option>
              <option value="OWN_RECORDS">Own Records Only</option>
            </select>
            <input
              value={scopeForm.scope_label}
              onChange={(e) => setScopeForm((p) => ({ ...p, scope_label: e.target.value }))}
              placeholder="Scope Label (e.g. Polonnaruwa Mill)"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
            >
              + Assign Data Scope
            </button>
          </form>
          <ul className="divide-y text-sm">
            {(dash?.scopes ?? []).map((s: any) => (
              <li key={s.id} className="py-2 flex justify-between">
                <span>
                  <strong>{s.scope_type}</strong> · {s.scope_label || 'Default scope'}
                </span>
                <span className="text-xs text-stone-500">User {s.user_id.slice(0, 8)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'templates' && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-xs text-stone-600">
              Editable starting role templates only — designations never automatically grant permissions.
            </p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await M06RbacAPI.seedTemplates();
                  onNotify('Seeded 15 enterprise role templates', 'success');
                  await loadAll();
                } catch (err: any) {
                  onNotify(err.response?.data?.message || 'Seed failed', 'error');
                }
              }}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold"
            >
              + Seed 15 Standard Templates
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {(dash?.templates ?? []).map((t: any) => (
              <div key={t.id} className="rounded-lg border border-stone-200 bg-[#f7f6f0] p-3">
                <div className="flex justify-between items-center">
                  <strong className="text-sm text-stone-900">{t.name}</strong>
                  <span className="font-mono text-[10px] text-emerald-800">{t.template_code}</span>
                </div>
                <p className="text-xs text-stone-600 mt-1">{t.description}</p>
                <p className="text-[11px] font-semibold text-amber-800 mt-1">
                  {(t.suggested_permissions_json || []).length} suggested permission(s)
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'conflicts' && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-sm text-stone-900">
              Segregation-of-Duties Conflict Detection ({detected.length} active conflict(s))
            </h4>
            <button
              type="button"
              onClick={async () => {
                try {
                  await M06RbacAPI.seedConflicts();
                  onNotify('Seeded 4 default SoD conflict rules', 'success');
                  await loadAll();
                } catch (err: any) {
                  onNotify(err.response?.data?.message || 'Seed failed', 'error');
                }
              }}
              className="px-3 py-1.5 bg-amber-500 text-white rounded-lg text-xs font-bold"
            >
              + Seed SoD Conflict Rules
            </button>
          </div>
          <ul className="divide-y text-sm">
            {detected.map((c, idx) => (
              <li key={idx} className="py-2 flex justify-between items-center">
                <span>
                  <strong className="text-red-700 mr-2">[{c.severity}] {c.conflict_code}</strong>
                  {c.email} — {c.conflict_name} ({c.permissions.join(' + ')})
                </span>
              </li>
            ))}
            {detected.length === 0 && (
              <li className="py-4 text-xs text-emerald-700 font-medium">
                No active SoD conflicts detected across user role assignments.
              </li>
            )}
          </ul>
        </div>
      )}

      {tab === 'revoke' && (
        <div className="bg-white rounded-xl border border-red-200 p-4 shadow-xs space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!window.confirm('Immediately revoke ALL roles, grants, delegations and sessions for this user?')) {
                return;
              }
              try {
                await M06RbacAPI.emergencyRevoke(revokeForm.user_id, revokeForm.reason);
                onNotify('Emergency access revocation executed & audited', 'success');
                setRevokeForm({ user_id: '', reason: '' });
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Emergency revoke failed', 'error');
              }
            }}
            className="grid grid-cols-1 md:grid-cols-3 gap-2"
          >
            <select
              required
              value={revokeForm.user_id}
              onChange={(e) => setRevokeForm((p) => ({ ...p, user_id: e.target.value }))}
              className="px-2 py-2 border rounded-lg text-xs"
            >
              <option value="">Select User for Emergency Revoke *</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email}
                </option>
              ))}
            </select>
            <input
              required
              value={revokeForm.reason}
              onChange={(e) => setRevokeForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Mandatory Security Reason *"
              className="px-2 py-2 border rounded-lg text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold"
            >
              Emergency Revoke All Access
            </button>
          </form>

          <div>
            <h4 className="font-bold text-xs uppercase text-stone-500 mb-2">
              Recent Permission Audit Trail ({dash?.recent_audit?.length ?? 0})
            </h4>
            <ul className="divide-y text-xs">
              {(dash?.recent_audit ?? []).slice(0, 15).map((a: any) => (
                <li key={a.id} className="py-1.5 flex justify-between">
                  <span>
                    <strong className="text-emerald-800 mr-2">{a.event_type}</strong>
                    {a.resource} {a.reason ? `— ${a.reason}` : ''}
                  </span>
                  <span className="text-stone-400">{new Date(a.created_at).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
