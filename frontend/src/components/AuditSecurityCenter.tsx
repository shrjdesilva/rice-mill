import { useCallback, useEffect, useState } from 'react';
import { M08AuditSecurityAPI } from '../services/endpoints';

interface Props {
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

export function AuditSecurityCenter({ onNotify }: Props) {
  const [subTab, setSubTab] = useState<
    'events' | 'incidents' | 'rules' | 'devices' | 'exports' | 'retention'
  >('events');
  const [dash, setDash] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const [evtForm, setEvtForm] = useState({
    category: 'FINANCIAL',
    severity: 'MEDIUM',
    outcome: 'SUCCESS',
    source_channel: 'WEB',
    module_code: 'M36',
    entity_type: 'journal_entry',
    entity_id: 'JE-001',
    summary: '',
  });

  const [incForm, setIncForm] = useState({
    title: '',
    category: 'AUTHENTICATION',
    severity: 'HIGH',
    summary: '',
  });

  const [devForm, setDevForm] = useState({
    device_type: 'WEIGHBRIDGE_XK315A',
    device_identifier: 'COM3-MILL-01',
    event_type: 'RAW_READING_MISMATCH',
    severity: 'HIGH',
    payload_summary: '',
  });

  const [expForm, setExpForm] = useState({
    export_type: 'AUDIT_EVIDENCE',
    format: 'JSON',
    category_filter: '',
    reason: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await M08AuditSecurityAPI.getDashboard().catch(() => ({ data: null }));
      setDash(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSeedDefaults = async () => {
    try {
      const res = await M08AuditSecurityAPI.seedDefaults();
      onNotify(
        `Seeded ${res.data?.rules_created ?? 0} alert rules and ${res.data?.policies_created ?? 0} retention policies`,
        'success',
      );
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to seed M08 defaults', 'error');
    }
  };

  const handleVerifyIntegrity = async () => {
    try {
      const res = await M08AuditSecurityAPI.verifyIntegrity();
      if (res.data?.valid) {
        onNotify(
          `SHA-256 hash chain VERIFIED (${res.data.total_events_checked} events intact)`,
          'success',
        );
      } else {
        onNotify(
          `TAMPER ALERT: ${res.data?.tampered_event_ids?.length ?? 0} altered event(s) detected!`,
          'error',
        );
      }
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Integrity verification failed', 'error');
    }
  };

  const handleRecordEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M08AuditSecurityAPI.recordEvent(evtForm);
      onNotify('Tamper-evident security event recorded in SHA-256 chain', 'success');
      setEvtForm((f) => ({ ...f, summary: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to record event', 'error');
    }
  };

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M08AuditSecurityAPI.createIncident(incForm);
      onNotify('Security incident opened and logged', 'success');
      setIncForm((f) => ({ ...f, title: '', summary: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to open incident', 'error');
    }
  };

  const handleUpdateIncident = async (id: string, status: string) => {
    const notes = window.prompt(
      status === 'RESOLVED' || status === 'CLOSED'
        ? `Enter mandatory resolution notes for ${status}:`
        : `Enter investigation notes for ${status}:`,
    );
    if (!notes || !notes.trim()) return;
    try {
      await M08AuditSecurityAPI.updateIncidentStatus(id, {
        status,
        investigation_notes: status === 'INVESTIGATING' ? notes.trim() : undefined,
        resolution_notes:
          status === 'RESOLVED' || status === 'CLOSED' ? notes.trim() : undefined,
      });
      onNotify(`Incident transitioned to ${status}`, 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to update incident', 'error');
    }
  };

  const handleRecordDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M08AuditSecurityAPI.recordDeviceEvent(devForm);
      onNotify('Device / integration security event recorded', 'success');
      setDevForm((f) => ({ ...f, payload_summary: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to record device event', 'error');
    }
  };

  const handleExportEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await M08AuditSecurityAPI.exportEvidence({
        ...expForm,
        category_filter: expForm.category_filter || undefined,
      });
      onNotify(
        `Controlled evidence package exported (${res.data?.records?.length ?? 0} records, SHA-256: ${String(res.data?.checksum_sha256 || '').slice(0, 12)}...)`,
        'success',
      );
      setExpForm((f) => ({ ...f, reason: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to export evidence', 'error');
    }
  };

  const s = dash?.summary || {};

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Security Events</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {s.total_security_events ?? 0}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">SHA-256 hash-chained</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Suspicious / Blocked</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {s.suspicious_events ?? 0} / {s.blocked_or_failed ?? 0}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Violations &amp; anomalies</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Open Incidents</div>
          <div className="text-2xl font-bold text-red-600 mt-1">{s.open_incidents ?? 0}</div>
          <div className="text-[11px] text-gray-500 mt-0.5">Active investigations</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Chain Integrity</div>
          <div
            className={`text-lg font-bold mt-1 ${
              s.chain_integrity_valid === false ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {s.chain_integrity_valid === false ? 'TAMPERED' : 'VERIFIED'}
          </div>
          <button
            onClick={() => void handleVerifyIntegrity()}
            className="text-[11px] text-emerald-700 underline mt-0.5"
          >
            Re-verify SHA-256 chain
          </button>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Alert Rules / Exports</div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">
            {s.active_alert_rules ?? 0} / {s.evidence_exports ?? 0}
          </div>
          <button
            onClick={() => void handleSeedDefaults()}
            className="text-[11px] text-emerald-700 underline mt-0.5"
          >
            Seed 6 rules &amp; 4 policies
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {(
          [
            ['events', 'Central Security Events'],
            ['incidents', 'Security Incidents'],
            ['rules', 'Alert Rules'],
            ['devices', 'Device & XK315A Security'],
            ['exports', 'Controlled Evidence Export'],
            ['retention', 'Retention Policies'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSubTab(key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              subTab === key
                ? 'bg-emerald-700 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && !dash ? (
        <div className="bg-white rounded-xl p-8 text-center text-sm text-gray-500">
          Loading M08 Audit &amp; Security telemetry...
        </div>
      ) : null}

      {/* 1. Security Events */}
      {subTab === 'events' && (
        <div className="space-y-4">
          <form
            onSubmit={handleRecordEvent}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Category</label>
              <select
                value={evtForm.category}
                onChange={(e) => setEvtForm({ ...evtForm, category: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {[
                  'AUTHENTICATION',
                  'USER_PERMISSION',
                  'APPROVAL',
                  'FINANCIAL',
                  'PROCUREMENT_INVENTORY',
                  'PRODUCTION',
                  'SALES_CREDIT',
                  'DEVICE_INTEGRATION',
                  'CONFIG',
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Outcome</label>
              <select
                value={evtForm.outcome}
                onChange={(e) => setEvtForm({ ...evtForm, outcome: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {['SUCCESS', 'REJECTED', 'BLOCKED', 'FAILED'].map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Channel</label>
              <select
                value={evtForm.source_channel}
                onChange={(e) => setEvtForm({ ...evtForm, source_channel: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {['WEB', 'MOBILE', 'WINDOWS_CONNECTOR', 'API', 'INTEGRATION'].map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Event Summary</label>
              <input
                placeholder="Describe security or audit event..."
                value={evtForm.summary}
                onChange={(e) => setEvtForm({ ...evtForm, summary: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              + Log Event
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Time</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Category / Channel</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Outcome</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Summary</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">SHA-256 Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.events || []).map((ev: any) => (
                  <tr key={ev.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2.5 whitespace-nowrap text-gray-600">
                      {new Date(ev.created_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-gray-900">
                      {ev.category} · <span className="text-gray-500">{ev.source_channel}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          ev.is_suspicious
                            ? 'bg-red-100 text-red-800'
                            : 'bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {ev.outcome}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-gray-700">{ev.summary}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-gray-500">
                      {String(ev.hash_chain || '').slice(0, 14)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Security Incidents */}
      {subTab === 'incidents' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateIncident}
            className="bg-white border border-red-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Title</label>
              <input
                placeholder="Incident headline"
                value={incForm.title}
                onChange={(e) => setIncForm({ ...incForm, title: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Severity</label>
              <select
                value={incForm.severity}
                onChange={(e) => setIncForm({ ...incForm, severity: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((sv) => (
                  <option key={sv} value={sv}>
                    {sv}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Summary</label>
              <input
                placeholder="Investigation scope and affected accounts/records"
                value={incForm.summary}
                onChange={(e) => setIncForm({ ...incForm, summary: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Open Incident
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Incident #</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Title</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Severity</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.incidents || []).map((inc: any) => (
                  <tr key={inc.id}>
                    <td className="px-3 py-2.5 font-mono font-semibold">{inc.incident_no}</td>
                    <td className="px-3 py-2.5 font-medium text-gray-900">{inc.title}</td>
                    <td className="px-3 py-2.5">{inc.severity}</td>
                    <td className="px-3 py-2.5">{inc.status}</td>
                    <td className="px-3 py-2.5 text-right space-x-1">
                      {inc.status === 'OPEN' && (
                        <button
                          onClick={() => void handleUpdateIncident(inc.id, 'INVESTIGATING')}
                          className="px-2 py-1 bg-amber-600 text-white rounded"
                        >
                          Investigate
                        </button>
                      )}
                      {['OPEN', 'INVESTIGATING', 'CONTAINED'].includes(inc.status) && (
                        <button
                          onClick={() => void handleUpdateIncident(inc.id, 'RESOLVED')}
                          className="px-2 py-1 bg-emerald-600 text-white rounded"
                        >
                          Resolve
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

      {/* 3. Alert Rules */}
      {subTab === 'rules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(dash?.rules || []).map((r: any) => (
            <div key={r.id} className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex justify-between items-center">
                <span className="font-mono text-xs font-bold text-emerald-800">{r.rule_code}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                  {r.severity}
                </span>
              </div>
              <div className="font-bold text-sm text-gray-900 mt-1">{r.name}</div>
              <p className="text-xs text-gray-600 mt-1">{r.description}</p>
              <div className="text-[11px] text-gray-500 mt-2">
                Threshold: <strong>{r.threshold_count}</strong> events in{' '}
                <strong>{r.window_minutes} min</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Device & Integration Security */}
      {subTab === 'devices' && (
        <div className="space-y-4">
          <form
            onSubmit={handleRecordDevice}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Device Type</label>
              <select
                value={devForm.device_type}
                onChange={(e) => setDevForm({ ...devForm, device_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {['WEIGHBRIDGE_XK315A', 'WINDOWS_GATEWAY', 'MOBILE_POS', 'API_CLIENT'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Device ID</label>
              <input
                value={devForm.device_identifier}
                onChange={(e) => setDevForm({ ...devForm, device_identifier: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Event Type</label>
              <select
                value={devForm.event_type}
                onChange={(e) => setDevForm({ ...devForm, event_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {[
                  'HEARTBEAT',
                  'DISCONNECT',
                  'TAMPER_ALERT',
                  'RAW_READING_MISMATCH',
                  'AUTH_FAILURE',
                  'SYNC_CONFLICT',
                ].map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Details</label>
              <input
                placeholder="Raw reading / gateway note"
                value={devForm.payload_summary}
                onChange={(e) => setDevForm({ ...devForm, payload_summary: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Log Device Event
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Recorded</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Device</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Event</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.device_logs || []).map((dl: any) => (
                  <tr key={dl.id}>
                    <td className="px-3 py-2.5 whitespace-nowrap text-gray-600">
                      {new Date(dl.recorded_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 font-medium">
                      {dl.device_type} ({dl.device_identifier})
                    </td>
                    <td className="px-3 py-2.5">{dl.event_type}</td>
                    <td className="px-3 py-2.5 text-gray-600">{dl.payload_summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Controlled Evidence Export */}
      {subTab === 'exports' && (
        <div className="space-y-4">
          <form
            onSubmit={handleExportEvidence}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Export Type</label>
              <select
                value={expForm.export_type}
                onChange={(e) => setExpForm({ ...expForm, export_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {[
                  'AUDIT_EVIDENCE',
                  'FINANCIAL_REPORT',
                  'INVENTORY_REPORT',
                  'SECURITY_INCIDENTS',
                  'ACCESS_REVIEW',
                ].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Audit Export Justification
              </label>
              <input
                placeholder="e.g. Statutory audit Q4 evidence package"
                value={expForm.reason}
                onChange={(e) => setExpForm({ ...expForm, reason: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Generate Signed Export
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Exported At</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Type</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Records</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Reason</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">SHA-256 Checksum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.export_logs || []).map((ex: any) => (
                  <tr key={ex.id}>
                    <td className="px-3 py-2.5 whitespace-nowrap text-gray-600">
                      {new Date(ex.exported_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 font-medium">{ex.export_type}</td>
                    <td className="px-3 py-2.5 text-right">{ex.record_count}</td>
                    <td className="px-3 py-2.5 text-gray-600">{ex.reason}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-gray-500">
                      {String(ex.checksum_sha256 || '').slice(0, 16)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Retention Policies */}
      {subTab === 'retention' && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Policy Code</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Log Category</th>
                <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Retention (Days)</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Immutable Lock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(dash?.retention_policies || []).map((p: any) => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5 font-mono font-semibold">{p.policy_code}</td>
                  <td className="px-3 py-2.5">{p.log_category}</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{p.retention_days} days</td>
                  <td className="px-3 py-2.5">
                    {p.immutable_lock ? 'Locked (WORM)' : 'Standard'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
