import { useCallback, useEffect, useState } from 'react';
import { M09ConfigAPI } from '../services/endpoints';

interface Props {
  currentUserId?: string;
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

export function EnterpriseConfigCenter({ currentUserId, onNotify }: Props) {
  const [tab, setTab] = useState<
    'registry' | 'approvals' | 'numbering' | 'uom' | 'integrations' | 'backups'
  >('registry');
  const [dash, setDash] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const [chgForm, setChgForm] = useState({
    config_key: '',
    scope_type: 'COMPANY',
    scope_id: '',
    new_value_raw: '',
    effective_from: '',
    reason: '',
  });

  const [uomForm, setUomForm] = useState({ from_uom: 'MT', to_uom: 'kg', quantity: '1' });
  const [uomResult, setUomResult] = useState<string | null>(null);

  const [intForm, setIntForm] = useState({
    integration_code: 'XK315A-MILL01',
    name: 'Mill 01 Weighbridge XK315A',
    integration_type: 'WEIGHBRIDGE_XK315A',
    endpoint_or_port: 'COM3:9600',
    credential_ref: 'LOCAL:WINDOWS_GATEWAY_TOKEN',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await M09ConfigAPI.getDashboard().catch(() => ({ data: null }));
      setDash(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSeed = async () => {
    try {
      const res = await M09ConfigAPI.seedDefaults();
      onNotify(
        `Seeded ${res.data?.definitions_created ?? 0} typed definitions, ${res.data?.numbering_created ?? 0} numbering rules & ${res.data?.uoms_created ?? 0} UOMs`,
        'success',
      );
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to seed M09 defaults', 'error');
    }
  };

  const handleCreateChange = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsed: any = chgForm.new_value_raw.trim();
    try {
      parsed = JSON.parse(parsed);
    } catch {
      // plain string
    }
    try {
      const res = await M09ConfigAPI.createChangeRequest({
        config_key: chgForm.config_key,
        scope_type: chgForm.scope_type,
        scope_id: chgForm.scope_type === 'COMPANY' ? undefined : chgForm.scope_id,
        new_value: parsed,
        effective_from: chgForm.effective_from || undefined,
        reason: chgForm.reason,
      });
      onNotify(
        `Config v${res.data?.version_no} recorded with status ${res.data?.status}`,
        'success',
      );
      setChgForm((f) => ({ ...f, new_value_raw: '', reason: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to submit config change', 'error');
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const res = await M09ConfigAPI.approveChange(id);
      onNotify(`Approved config change -> ${res.data?.status}`, 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Approval blocked', 'error');
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt('Rejection reason:');
    if (!reason?.trim()) return;
    try {
      await M09ConfigAPI.rejectChange(id, reason.trim());
      onNotify('Configuration change rejected', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to reject', 'error');
    }
  };

  const handlePreviewNumber = async (docType: string) => {
    try {
      const res = await M09ConfigAPI.previewNumber(docType, 'M01');
      onNotify(`Next preview for ${docType}: ${res.data?.preview}`, 'success');
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Preview failed', 'error');
    }
  };

  const handleConvertUom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await M09ConfigAPI.convertUom({
        from_uom: uomForm.from_uom,
        to_uom: uomForm.to_uom,
        quantity: Number(uomForm.quantity),
      });
      setUomResult(
        `${res.data.input_quantity} ${res.data.from_uom} = ${res.data.converted_quantity} ${res.data.to_uom}`,
      );
    } catch (err: any) {
      setUomResult(null);
      onNotify(err.response?.data?.message || 'Invalid UOM conversion', 'error');
    }
  };

  const handleSaveIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M09ConfigAPI.upsertIntegration(intForm);
      onNotify('Integration registered with secure credential reference', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to save integration', 'error');
    }
  };

  const handleBackup = async () => {
    try {
      const res = await M09ConfigAPI.createBackup('COMPANY_ALL');
      onNotify(
        `Sanitized backup ${res.data?.backup_code} created (SHA-256: ${String(res.data?.checksum_sha256 || '').slice(0, 12)}…)`,
        'success',
      );
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Backup failed', 'error');
    }
  };

  const s = dash?.summary || {};

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Typed Definitions</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{s.total_definitions ?? 0}</div>
          <button onClick={() => void handleSeed()} className="text-[11px] text-emerald-700 underline mt-0.5">
            Seed 16 ERP definitions + UOMs
          </button>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Pending Approvals</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{s.pending_approvals ?? 0}</div>
          <div className="text-[11px] text-gray-500 mt-0.5">
            Scheduled: {s.scheduled_changes ?? 0}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Mill Overrides</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{s.mill_overrides ?? 0}</div>
          <div className="text-[11px] text-gray-500 mt-0.5">Inherited hierarchy</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Numbering / UOM</div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">
            {s.numbering_rules ?? 0} / {s.uoms_configured ?? 0}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Concurrency-safe sequences</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Integrations / Backups</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {s.integrations_count ?? 0} / {s.backups_count ?? 0}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Secret-free snapshots</div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {(
          [
            ['registry', 'Typed Registry & Overrides'],
            ['approvals', 'Version History & Approvals'],
            ['numbering', 'Document Numbering'],
            ['uom', 'UOM & Conversions'],
            ['integrations', 'Integrations & XK315A'],
            ['backups', 'Sanitized Backups'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === key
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
          Loading M09 Enterprise Configuration Engine...
        </div>
      ) : null}

      {/* 1. Typed Registry & Change Request */}
      {tab === 'registry' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateChange}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
          >
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Config Key</label>
              <select
                value={chgForm.config_key}
                onChange={(e) => setChgForm({ ...chgForm, config_key: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              >
                <option value="">Select defined key...</option>
                {(dash?.definitions || []).map((d: any) => (
                  <option key={d.id} value={d.config_key}>
                    [{d.category}] {d.config_key}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Scope</label>
              <select
                value={chgForm.scope_type}
                onChange={(e) => setChgForm({ ...chgForm, scope_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {['COMPANY', 'MILL', 'BRANCH', 'WAREHOUSE'].map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">New Value</label>
              <input
                placeholder="e.g. 13.5 or true"
                value={chgForm.new_value_raw}
                onChange={(e) => setChgForm({ ...chgForm, new_value_raw: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Reason</label>
              <input
                placeholder="Change justification"
                value={chgForm.reason}
                onChange={(e) => setChgForm({ ...chgForm, reason: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Submit Version
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Category</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Config Key</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Default</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Enforcement</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.definitions || []).map((d: any) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2.5 font-semibold text-emerald-800">{d.category}</td>
                    <td className="px-3 py-2.5 font-mono text-gray-900">{d.config_key}</td>
                    <td className="px-3 py-2.5 font-mono text-gray-700">
                      {JSON.stringify(d.default_value_json)}
                    </td>
                    <td className="px-3 py-2.5">
                      {d.centrally_enforced ? (
                        <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-semibold">
                          Central Lock
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                          {(d.permitted_scopes_json || []).join(' / ')}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600">{d.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Version History & Approvals */}
      {tab === 'approvals' && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Key / Ver</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Scope</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Old → New</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Status</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Reason</th>
                <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(dash?.versions || []).map((v: any) => (
                <tr key={v.id}>
                  <td className="px-3 py-2.5 font-mono font-semibold">
                    {v.config_key} (v{v.version_no})
                  </td>
                  <td className="px-3 py-2.5">{v.scope_type}</td>
                  <td className="px-3 py-2.5 font-mono">
                    {JSON.stringify(v.previous_value_json)} →{' '}
                    <strong className="text-emerald-800">{JSON.stringify(v.new_value_json)}</strong>
                  </td>
                  <td className="px-3 py-2.5 font-semibold">{v.status}</td>
                  <td className="px-3 py-2.5 text-gray-600">{v.reason}</td>
                  <td className="px-3 py-2.5 text-right space-x-1">
                    {v.status === 'SUBMITTED' && v.created_by !== currentUserId ? (
                      <>
                        <button
                          onClick={() => void handleApprove(v.id)}
                          className="px-2 py-1 bg-emerald-600 text-white rounded"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => void handleReject(v.id)}
                          className="px-2 py-1 bg-red-600 text-white rounded"
                        >
                          Reject
                        </button>
                      </>
                    ) : v.status === 'SUBMITTED' ? (
                      <span className="text-amber-700">SoD: self-approval blocked</span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. Document Numbering */}
      {tab === 'numbering' && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Document Type</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Prefix</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Format</th>
                <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Issued Seq</th>
                <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(dash?.numbering_rules || []).map((n: any) => (
                <tr key={n.id}>
                  <td className="px-3 py-2.5 font-semibold">{n.document_type}</td>
                  <td className="px-3 py-2.5 font-mono">{n.prefix}</td>
                  <td className="px-3 py-2.5 text-gray-600">
                    {n.include_mill_code ? 'Mill + ' : ''}
                    {n.include_year ? 'Year + ' : ''}
                    {n.min_digits} digits
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono">{n.current_seq}</td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      onClick={() => void handlePreviewNumber(n.document_type)}
                      className="text-emerald-700 font-semibold hover:underline"
                    >
                      Preview Next
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. UOM & Conversions */}
      {tab === 'uom' && (
        <div className="space-y-4">
          <form
            onSubmit={handleConvertUom}
            className="bg-white border border-gray-200 rounded-xl p-4 flex flex-wrap gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Quantity</label>
              <input
                type="number"
                step="0.001"
                value={uomForm.quantity}
                onChange={(e) => setUomForm({ ...uomForm, quantity: e.target.value })}
                className="border border-gray-300 rounded-lg px-2.5 py-2 text-xs w-28"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">From</label>
              <input
                value={uomForm.from_uom}
                onChange={(e) => setUomForm({ ...uomForm, from_uom: e.target.value })}
                className="border border-gray-300 rounded-lg px-2.5 py-2 text-xs w-24"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">To</label>
              <input
                value={uomForm.to_uom}
                onChange={(e) => setUomForm({ ...uomForm, to_uom: e.target.value })}
                className="border border-gray-300 rounded-lg px-2.5 py-2 text-xs w-24"
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Test Conversion
            </button>
            {uomResult && <span className="text-xs font-bold text-emerald-800">{uomResult}</span>}
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Code</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Name</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Class</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Factor to Base</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.uoms || []).map((u: any) => (
                  <tr key={u.id}>
                    <td className="px-3 py-2.5 font-mono font-semibold">{u.uom_code}</td>
                    <td className="px-3 py-2.5">{u.name}</td>
                    <td className="px-3 py-2.5">{u.uom_class}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{u.conversion_to_base}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Integrations */}
      {tab === 'integrations' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveIntegration}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Code</label>
              <input
                value={intForm.integration_code}
                onChange={(e) => setIntForm({ ...intForm, integration_code: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Type</label>
              <select
                value={intForm.integration_type}
                onChange={(e) => setIntForm({ ...intForm, integration_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {[
                  'WEIGHBRIDGE_XK315A',
                  'WINDOWS_GATEWAY',
                  'EMAIL_SMTP',
                  'SMS_GATEWAY',
                  'WHATSAPP_API',
                  'PAYMENT_GATEWAY',
                  'WEBHOOK',
                ].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Endpoint / COM Port</label>
              <input
                value={intForm.endpoint_or_port}
                onChange={(e) => setIntForm({ ...intForm, endpoint_or_port: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Credential Vault Ref</label>
              <input
                value={intForm.credential_ref}
                onChange={(e) => setIntForm({ ...intForm, credential_ref: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Save Integration
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Code</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Type</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Endpoint / Port</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Vault Ref</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.integrations || []).map((i: any) => (
                  <tr key={i.id}>
                    <td className="px-3 py-2.5 font-mono font-semibold">{i.integration_code}</td>
                    <td className="px-3 py-2.5">{i.integration_type}</td>
                    <td className="px-3 py-2.5 font-mono">{i.endpoint_or_port}</td>
                    <td className="px-3 py-2.5 font-mono text-gray-500">{i.credential_ref || '—'}</td>
                    <td className="px-3 py-2.5">{i.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Sanitized Backups */}
      {tab === 'backups' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white border border-gray-200 rounded-xl p-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Secret-Free Configuration Backups (SHA-256 Verified)
              </h3>
              <p className="text-xs text-gray-600">
                Exports active configuration versions, numbering rules, UOMs, and sanitized integration metadata.
              </p>
            </div>
            <button
              onClick={() => void handleBackup()}
              className="bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              + Create Snapshot Backup
            </button>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Backup Code</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Scope</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Created</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">SHA-256 Checksum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.backups || []).map((b: any) => (
                  <tr key={b.id}>
                    <td className="px-3 py-2.5 font-mono font-semibold">{b.backup_code}</td>
                    <td className="px-3 py-2.5">{b.scope_label}</td>
                    <td className="px-3 py-2.5">{new Date(b.created_at).toLocaleString()}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-gray-500">
                      {String(b.checksum_sha256 || '').slice(0, 16)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
