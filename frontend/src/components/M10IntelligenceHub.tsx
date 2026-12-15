import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { M10IntelligenceAPI } from '../services/endpoints';

export function M10IntelligenceHub() {
  const [tab, setTab] = useState<
    'inbox' | 'mills' | 'dashboards' | 'rules' | 'schedules' | 'health'
  >('inbox');
  const [hub, setHub] = useState<any>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [alertForm, setAlertForm] = useState({
    category: 'MANAGEMENT',
    priority: 'HIGH',
    title: '',
    message: '',
  });

  const loadHub = useCallback(async () => {
    const res = await M10IntelligenceAPI.getHub().catch(() => ({ data: null }));
    setHub(res.data);
  }, []);

  useEffect(() => {
    void loadHub();
  }, [loadHub]);

  const handleSeed = async () => {
    try {
      const res = await M10IntelligenceAPI.seedDefaults();
      setStatusMsg(
        `Seeded ${res.data?.rules_created ?? 0} notification rules & ${res.data?.schedules_created ?? 0} Asia/Colombo report schedules`,
      );
      await loadHub();
    } catch (err: any) {
      setStatusMsg(err.response?.data?.message || 'Seed failed');
    }
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M10IntelligenceAPI.dispatchNotification(alertForm);
      setAlertForm({ category: 'MANAGEMENT', priority: 'HIGH', title: '', message: '' });
      setStatusMsg('Notification dispatched to inbox');
      await loadHub();
    } catch (err: any) {
      setStatusMsg(err.response?.data?.message || 'Dispatch failed');
    }
  };

  const handleMarkRead = async (id: string) => {
    await M10IntelligenceAPI.markRead(id);
    await loadHub();
  };

  const handleAck = async (id: string) => {
    await M10IntelligenceAPI.acknowledge(id);
    await loadHub();
  };

  const handleMarkAllRead = async () => {
    await M10IntelligenceAPI.markAllRead();
    await loadHub();
  };

  const handleToggleSchedule = async (id: string) => {
    await M10IntelligenceAPI.toggleSchedule(id);
    await loadHub();
  };

  const s = hub?.summary || {};
  const health = hub?.health || {};

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            M10 – Management Intelligence &amp; Notification Engine
          </span>
          <h3 className="text-lg font-extrabold text-stone-900">
            Live Alerts, Mill Comparison, Role Dashboards &amp; System Health
          </h3>
          {hub?.refreshed_at && (
            <p className="text-xs text-stone-500">
              Data freshness: {new Date(hub.refreshed_at).toLocaleString()} · Unread:{' '}
              <strong>{s.unread_notifications ?? 0}</strong> · Critical:{' '}
              <strong className="text-red-600">{s.critical_unread ?? 0}</strong>
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void handleSeed()}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            Seed 7 Rules &amp; 3 Schedules
          </button>
          <button
            onClick={() => void loadHub()}
            className="px-3 py-1.5 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 text-xs font-semibold"
          >
            Refresh Live
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 flex justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg(null)} className="font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-2">
        {(
          [
            ['inbox', `Notification Inbox (${s.unread_notifications ?? 0})`],
            ['mills', `Mill Comparison (${s.mills_monitored ?? 0})`],
            ['dashboards', 'Role Dashboards (10)'],
            ['rules', `Alert Rules (${s.active_rules ?? 0})`],
            ['schedules', `Scheduled Reports (${s.active_schedules ?? 0})`],
            ['health', `IT Health (${health.status || 'LIVE'})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === key
                ? 'bg-emerald-800 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. Notification Inbox */}
      {tab === 'inbox' && (
        <div className="space-y-4">
          <form
            onSubmit={handleDispatch}
            className="grid grid-cols-1 md:grid-cols-5 gap-2.5 bg-stone-50 p-3 rounded-xl border border-stone-200"
          >
            <select
              value={alertForm.category}
              onChange={(e) => setAlertForm({ ...alertForm, category: e.target.value })}
              className="border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
            >
              {[
                'MANAGEMENT',
                'PROCUREMENT',
                'FARMER_PAYMENTS',
                'PRODUCTION',
                'INVENTORY',
                'PACKAGING',
                'SALES',
                'CREDIT',
                'FINANCE',
                'SECURITY',
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={alertForm.priority}
              onChange={(e) => setAlertForm({ ...alertForm, priority: e.target.value })}
              className="border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
            >
              {['INFO', 'NORMAL', 'HIGH', 'CRITICAL'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              placeholder="Alert title"
              value={alertForm.title}
              onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })}
              className="border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              required
            />
            <input
              placeholder="Actionable message"
              value={alertForm.message}
              onChange={(e) => setAlertForm({ ...alertForm, message: e.target.value })}
              className="border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
            >
              + Send Alert
            </button>
          </form>

          <div className="flex justify-end">
            <button
              onClick={() => void handleMarkAllRead()}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Mark all as read
            </button>
          </div>

          <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
            {(hub?.notifications || []).length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500">
                Your notification inbox is clear.
              </div>
            ) : (
              (hub?.notifications || []).map((n: any) => (
                <div
                  key={n.id}
                  className={`p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                    n.is_read ? 'bg-white' : 'bg-amber-50/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          n.priority === 'CRITICAL'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {n.priority}
                      </span>
                      <span className="font-bold text-stone-900">{n.title}</span>
                      <span className="text-stone-400">({n.category})</span>
                    </div>
                    <p className="text-stone-600 mt-0.5">{n.message}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!n.is_read && (
                      <button
                        onClick={() => void handleMarkRead(n.id)}
                        className="px-2 py-1 rounded bg-stone-200 text-stone-800 hover:bg-stone-300"
                      >
                        Read
                      </button>
                    )}
                    {!n.is_acknowledged && (
                      <button
                        onClick={() => void handleAck(n.id)}
                        className="px-2 py-1 rounded bg-emerald-700 text-white hover:bg-emerald-800"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 2. Mill Comparison (Strict Ownership Separation) */}
      {tab === 'mills' && (
        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="min-w-full divide-y divide-stone-200 text-xs">
            <thead className="bg-stone-50">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold text-stone-700">Mill</th>
                <th className="px-3 py-2.5 text-left font-semibold text-stone-700">Status</th>
                <th className="px-3 py-2.5 text-right font-semibold text-emerald-800">
                  Company-Owned Paddy (kg)
                </th>
                <th className="px-3 py-2.5 text-right font-semibold text-amber-800">
                  Customer-Owned Paddy (kg)
                </th>
                <th className="px-3 py-2.5 text-right font-semibold text-stone-700">Active Lots</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(hub?.mill_comparison || []).map((m: any) => (
                <tr key={m.mill_id}>
                  <td className="px-3 py-2.5 font-semibold text-stone-900">{m.mill_name}</td>
                  <td className="px-3 py-2.5">{m.mill_status}</td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-emerald-800">
                    {Number(m.company_paddy_kg || 0).toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-amber-800">
                    {Number(m.customer_paddy_kg || 0).toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right">{m.paddy_lots_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. Role-Based Dashboards */}
      {tab === 'dashboards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(hub?.templates || []).map((t: any) => (
            <Link
              key={t.key}
              to={t.route}
              className="rounded-xl border border-stone-200 bg-[#f7f6f0] hover:border-emerald-500 p-3.5 transition block"
            >
              <div className="text-[10px] font-bold uppercase text-emerald-700">{t.module}</div>
              <div className="text-xs font-bold text-stone-900 mt-1">{t.name}</div>
              <div className="text-[11px] text-emerald-800 mt-2 font-semibold">Open →</div>
            </Link>
          ))}
        </div>
      )}

      {/* 4. Notification Rules */}
      {tab === 'rules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(hub?.rules || []).map((r: any) => (
            <div key={r.id} className="border border-stone-200 rounded-xl p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="font-mono font-bold text-emerald-800">{r.rule_code}</span>
                <span className="font-semibold text-amber-800">{r.priority}</span>
              </div>
              <div className="font-bold text-stone-900 mt-1">{r.name}</div>
              <div className="text-stone-600 mt-1">
                Recipient: <strong>{r.recipient_role}</strong> · Escalates to:{' '}
                <strong>{r.escalation_role}</strong> ({r.escalation_minutes}m)
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. Scheduled Reports */}
      {tab === 'schedules' && (
        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="min-w-full divide-y divide-stone-200 text-xs">
            <thead className="bg-stone-50">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold text-stone-700">Schedule</th>
                <th className="px-3 py-2.5 text-left font-semibold text-stone-700">Frequency</th>
                <th className="px-3 py-2.5 text-left font-semibold text-stone-700">Timezone</th>
                <th className="px-3 py-2.5 text-left font-semibold text-stone-700">Status</th>
                <th className="px-3 py-2.5 text-right font-semibold text-stone-700">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(hub?.schedules || []).map((sc: any) => (
                <tr key={sc.id}>
                  <td className="px-3 py-2.5 font-semibold text-stone-900">{sc.name}</td>
                  <td className="px-3 py-2.5">{sc.frequency}</td>
                  <td className="px-3 py-2.5 font-mono">{sc.timezone}</td>
                  <td className="px-3 py-2.5 font-semibold">{sc.status}</td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      onClick={() => void handleToggleSchedule(sc.id)}
                      className="text-emerald-700 font-semibold hover:underline"
                    >
                      {sc.status === 'ACTIVE' ? 'Pause' : 'Resume'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 6. Live IT & System Health */}
      {tab === 'health' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-stone-200 p-3.5">
            <div className="text-stone-500 font-semibold">MySQL 8 Connection</div>
            <div className="text-base font-bold text-emerald-700 mt-1">
              {health.database_connected ? `CONNECTED (${health.database_latency_ms}ms)` : 'DOWN'}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 p-3.5">
            <div className="text-stone-500 font-semibold">API Uptime &amp; Heap</div>
            <div className="text-base font-bold text-stone-900 mt-1">
              {health.uptime_seconds ?? 0}s · {health.heap_used_mb ?? 0} MB
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 p-3.5">
            <div className="text-stone-500 font-semibold">M07 Pending Approvals</div>
            <div className="text-base font-bold text-amber-700 mt-1">
              {health.pending_m07_approvals ?? 0}
            </div>
          </div>
          <div className="rounded-xl border border-stone-200 p-3.5">
            <div className="text-stone-500 font-semibold">M08 Open Incidents</div>
            <div className="text-base font-bold text-red-700 mt-1">
              {health.open_security_incidents ?? 0}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
