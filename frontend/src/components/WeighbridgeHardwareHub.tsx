import { useCallback, useEffect, useState } from 'react';
import { M14WeighbridgeAPI } from '../services/endpoints';

interface Props {
  mills: Array<{ id: string; name: string }>;
  onNotify: (msg: string, type: 'success' | 'error') => void;
  onRefresh: () => void;
}

export function WeighbridgeHardwareHub({ mills, onNotify, onRefresh }: Props) {
  const [tab, setTab] = useState<'sessions' | 'connectors' | 'diagnostics' | 'calibrations'>(
    'sessions',
  );
  const [dash, setDash] = useState<any>(null);
  const [issuedToken, setIssuedToken] = useState<string | null>(null);

  const [connForm, setConnForm] = useState({
    mill_id: mills[0]?.id || '',
    connector_code: 'WIN-XK315A-01',
    host_name: 'MILL-WB-PC-01',
    com_port: 'COM3',
    baud_rate: '9600',
  });

  const [diagForm, setDiagForm] = useState({
    sample_label: 'KNOWN_TEST_LOAD',
    raw_text: '',
    raw_hex: '',
  });

  const [sessForm, setSessForm] = useState({
    mill_id: mills[0]?.id || '',
    vehicle_number: '',
    driver_name: '',
    transaction_type: 'PADDY_PURCHASE',
    source_mode: 'ELECTRONIC',
    reason: '',
  });

  const [calForm, setCalForm] = useState({
    device_id: '',
    certificate_no: '',
    issuer: '',
    calibration_date: new Date().toISOString().slice(0, 10),
    expiry_date: `${new Date().getFullYear() + 1}-12-31`,
    verification_result: 'PASS',
  });

  const loadAll = useCallback(async () => {
    const res = await M14WeighbridgeAPI.getDashboard().catch(() => ({ data: null }));
    setDash(res.data);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRegisterConnector = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await M14WeighbridgeAPI.registerConnector({
        ...connForm,
        mill_id: connForm.mill_id || mills[0]?.id,
        baud_rate: Number(connForm.baud_rate),
      });
      setIssuedToken(res.data?.issued_connector_token_once || null);
      onNotify(
        `Windows Connector ${res.data?.connector?.connector_code} registered (RS232 unverified diagnostic mode)`,
        'success',
      );
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Connector registration failed', 'error');
    }
  };

  const handleCaptureDiag = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M14WeighbridgeAPI.recordDiagnosticSample(diagForm);
      onNotify('Raw XK315A serial diagnostic sample recorded', 'success');
      setDiagForm((f) => ({ ...f, raw_text: '', raw_hex: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to capture raw sample', 'error');
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M14WeighbridgeAPI.createSession({
        ...sessForm,
        mill_id: sessForm.mill_id || mills[0]?.id,
      });
      onNotify('Weighing session started', 'success');
      setSessForm((f) => ({ ...f, vehicle_number: '', driver_name: '', reason: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to start session', 'error');
    }
  };

  const handleCaptureWeight = async (id: string, stage: 'gross' | 'tare') => {
    const weightStr = window.prompt(`Enter ${stage.toUpperCase()} weight (kg):`);
    if (!weightStr || Number.isNaN(Number(weightStr))) return;
    try {
      if (stage === 'gross') {
        await M14WeighbridgeAPI.captureGross(id, { weight_kg: Number(weightStr), is_stable: true });
        onNotify('Gross weight captured', 'success');
      } else {
        const res = await M14WeighbridgeAPI.captureTare(id, {
          weight_kg: Number(weightStr),
          is_stable: true,
        });
        onNotify(
          `Session completed & immutable ticket ${res.data?.ticket?.ticket_number} generated`,
          'success',
        );
        onRefresh();
      }
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || `Failed to capture ${stage}`, 'error');
    }
  };

  const handleReweigh = async (id: string) => {
    const reason = window.prompt('Enter mandatory reweigh reason:');
    if (!reason?.trim()) return;
    try {
      await M14WeighbridgeAPI.reweigh(id, reason.trim());
      onNotify('Linked reweigh session created (original preserved)', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to initiate reweigh', 'error');
    }
  };

  const handleCreateCalibration = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M14WeighbridgeAPI.createCalibration(calForm);
      onNotify('Calibration certificate recorded', 'success');
      setCalForm((f) => ({ ...f, certificate_no: '', issuer: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to record calibration', 'error');
    }
  };

  const s = dash?.summary || {};

  return (
    <div className="space-y-5 pt-6 border-t border-gray-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            M14 – XK315A Windows RS232 Connector, Live Sessions, Diagnostics &amp; Calibration Hub
          </h3>
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1 mt-1 inline-block">
            ⚠️ XK315A Protocol Status: Unverified until physical RS232 COM port diagnostic frames are
            captured and confirmed ({s.verified_protocol_devices ?? 0} verified /{' '}
            {s.registered_devices ?? 0} registered).
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Weighing Sessions</div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            {s.completed_sessions ?? 0} / {s.sessions_total ?? 0}
          </div>
          <div className="text-[11px] text-gray-500">
            Net: {Number(s.total_net_weight_kg ?? 0).toLocaleString()} kg
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Electronic vs Manual
          </div>
          <div className="text-xl font-bold text-emerald-800 mt-1">
            {s.electronic_sessions ?? 0} / {s.manual_sessions ?? 0}
          </div>
          <div className="text-[11px] text-gray-500">Source labeled cleanly</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Windows Connectors
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            {s.connectors_online ?? 0} / {s.windows_connectors ?? 0}
          </div>
          <div className="text-[11px] text-gray-500">RS232 / DB9 @ 9600 default</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">
            Raw Samples / Offline Sync
          </div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            {s.raw_diagnostic_samples ?? 0} / {s.offline_sync_events ?? 0}
          </div>
          <div className="text-[11px] text-gray-500">SQLite idempotent queue</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase">Calibration Alerts</div>
          <div className="text-xl font-bold text-red-600 mt-1">{s.calibrations_expired ?? 0}</div>
          <div className="text-[11px] text-gray-500">Expired certificates</div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {(
          [
            ['sessions', 'Weighing Sessions & Reweigh'],
            ['connectors', 'Windows RS232 Connectors'],
            ['diagnostics', 'Raw XK315A Serial Diagnostics'],
            ['calibrations', 'Calibration Certificates'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              tab === k ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* 1. Weighing Sessions */}
      {tab === 'sessions' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateSession}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end text-xs"
          >
            <select
              value={sessForm.mill_id}
              onChange={(e) => setSessForm({ ...sessForm, mill_id: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            >
              <option value="">Mill...</option>
              {mills.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Vehicle # (WP-LA-1234)"
              value={sessForm.vehicle_number}
              onChange={(e) => setSessForm({ ...sessForm, vehicle_number: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <select
              value={sessForm.transaction_type}
              onChange={(e) => setSessForm({ ...sessForm, transaction_type: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            >
              <option value="PADDY_PURCHASE">Paddy Purchase (Company)</option>
              <option value="CUSTOMER_MILLING_SERVICE">Customer Milling Service</option>
              <option value="INTER_MILL_TRANSFER">Inter-Mill Transfer</option>
              <option value="FINISHED_GOODS_DISPATCH">Finished Goods Dispatch</option>
            </select>
            <select
              value={sessForm.source_mode}
              onChange={(e) => setSessForm({ ...sessForm, source_mode: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            >
              <option value="ELECTRONIC">ELECTRONIC</option>
              <option value="MANUAL">MANUAL (Reason Required)</option>
            </select>
            <input
              placeholder="Manual Reason / Driver"
              value={sessForm.reason}
              onChange={(e) => setSessForm({ ...sessForm, reason: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required={sessForm.source_mode === 'MANUAL'}
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Start Session
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Session #</th>
                  <th className="px-3 py-2 text-left">Vehicle / Mode</th>
                  <th className="px-3 py-2 text-right">Gross</th>
                  <th className="px-3 py-2 text-right">Tare</th>
                  <th className="px-3 py-2 text-right">Net</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.sessions || []).map((sRow: any) => (
                  <tr key={sRow.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{sRow.session_number}</td>
                    <td className="px-3 py-2">
                      {sRow.vehicle_number} · <span className="text-gray-500">{sRow.source_mode}</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono">{sRow.gross_weight_kg ?? '—'}</td>
                    <td className="px-3 py-2 text-right font-mono">{sRow.tare_weight_kg ?? '—'}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-emerald-800">
                      {sRow.net_weight_kg ?? '—'}
                    </td>
                    <td className="px-3 py-2">{sRow.status}</td>
                    <td className="px-3 py-2 text-right space-x-1">
                      {sRow.status === 'WAITING_GROSS' && (
                        <button
                          onClick={() => void handleCaptureWeight(sRow.id, 'gross')}
                          className="px-2 py-1 bg-emerald-600 text-white rounded"
                        >
                          Capture Gross
                        </button>
                      )}
                      {sRow.status === 'GROSS_CAPTURED' && (
                        <button
                          onClick={() => void handleCaptureWeight(sRow.id, 'tare')}
                          className="px-2 py-1 bg-blue-600 text-white rounded"
                        >
                          Capture Tare
                        </button>
                      )}
                      {sRow.status === 'COMPLETED' && (
                        <button
                          onClick={() => void handleReweigh(sRow.id)}
                          className="px-2 py-1 bg-amber-600 text-white rounded"
                        >
                          Reweigh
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

      {/* 2. Windows RS232 Connectors */}
      {tab === 'connectors' && (
        <div className="space-y-4">
          {issuedToken && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs">
              <strong>One-Time Connector Token (save securely in Windows Gateway env):</strong>{' '}
              <code className="font-mono select-all">{issuedToken}</code>
            </div>
          )}
          <form
            onSubmit={handleRegisterConnector}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end text-xs"
          >
            <input
              placeholder="Connector Code"
              value={connForm.connector_code}
              onChange={(e) => setConnForm({ ...connForm, connector_code: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              placeholder="Windows Host PC"
              value={connForm.host_name}
              onChange={(e) => setConnForm({ ...connForm, host_name: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              placeholder="COM Port (COM3)"
              value={connForm.com_port}
              onChange={(e) => setConnForm({ ...connForm, com_port: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              type="number"
              placeholder="Baud Rate (9600)"
              value={connForm.baud_rate}
              onChange={(e) => setConnForm({ ...connForm, baud_rate: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Register Connector
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Code</th>
                  <th className="px-3 py-2 text-left">Windows Host / Port</th>
                  <th className="px-3 py-2 text-left">Parser Status</th>
                  <th className="px-3 py-2 text-left">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.connectors || []).map((c: any) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{c.connector_code}</td>
                    <td className="px-3 py-2">
                      {c.host_name} · {c.com_port} @ {c.baud_rate} {c.data_bits}N{c.stop_bits}
                    </td>
                    <td className="px-3 py-2 font-mono text-amber-800">
                      {c.protocol_parser_version}
                    </td>
                    <td className="px-3 py-2">{c.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Raw Diagnostics */}
      {tab === 'diagnostics' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCaptureDiag}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-2.5 items-end text-xs"
          >
            <select
              value={diagForm.sample_label}
              onChange={(e) => setDiagForm({ ...diagForm, sample_label: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            >
              {['NO_LOAD', 'KNOWN_TEST_LOAD', 'CHANGING', 'STABLE', 'REMOVAL', 'DIAGNOSTIC'].map(
                (l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ),
              )}
            </select>
            <input
              placeholder="Raw ASCII Text (optional)"
              value={diagForm.raw_text}
              onChange={(e) => setDiagForm({ ...diagForm, raw_text: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
            />
            <input
              placeholder="Raw Hex Bytes (e.g. 53542c4753...)"
              value={diagForm.raw_hex}
              onChange={(e) => setDiagForm({ ...diagForm, raw_hex: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2 font-mono"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Log Raw Frame
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Captured</th>
                  <th className="px-3 py-2 text-left">Condition</th>
                  <th className="px-3 py-2 text-left">Raw Text</th>
                  <th className="px-3 py-2 text-left">Hex Bytes</th>
                  <th className="px-3 py-2 text-left">Protocol Verified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.diagnostics || []).map((d: any) => (
                  <tr key={d.id}>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">
                      {new Date(d.captured_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 font-semibold">{d.sample_label}</td>
                    <td className="px-3 py-2 font-mono">{d.raw_text || '—'}</td>
                    <td className="px-3 py-2 font-mono text-gray-600">{d.raw_hex}</td>
                    <td className="px-3 py-2">
                      {d.is_verified_protocol ? 'VERIFIED' : 'UNVERIFIED_DIAGNOSTIC'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Calibrations */}
      {tab === 'calibrations' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateCalibration}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end text-xs"
          >
            <select
              value={calForm.device_id}
              onChange={(e) => setCalForm({ ...calForm, device_id: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            >
              <option value="">Select weighbridge...</option>
              {(dash?.devices || []).map((dv: any) => (
                <option key={dv.id} value={dv.id}>
                  {dv.device_code} ({dv.model})
                </option>
              ))}
            </select>
            <input
              placeholder="Certificate #"
              value={calForm.certificate_no}
              onChange={(e) => setCalForm({ ...calForm, certificate_no: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              placeholder="Issuer / Lab"
              value={calForm.issuer}
              onChange={(e) => setCalForm({ ...calForm, issuer: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              type="date"
              value={calForm.calibration_date}
              onChange={(e) => setCalForm({ ...calForm, calibration_date: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <input
              type="date"
              value={calForm.expiry_date}
              onChange={(e) => setCalForm({ ...calForm, expiry_date: e.target.value })}
              className="border border-gray-300 rounded-lg px-2.5 py-2"
              required
            />
            <button
              type="submit"
              className="bg-emerald-700 text-white font-semibold px-3 py-2 rounded-lg"
            >
              + Add Certificate
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto text-xs">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Certificate #</th>
                  <th className="px-3 py-2 text-left">Issuer</th>
                  <th className="px-3 py-2 text-left">Valid Window</th>
                  <th className="px-3 py-2 text-left">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.calibrations || []).map((c: any) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{c.certificate_no}</td>
                    <td className="px-3 py-2">{c.issuer}</td>
                    <td className="px-3 py-2">
                      {c.calibration_date} → {c.expiry_date}
                    </td>
                    <td className="px-3 py-2">
                      {c.verification_result} ({c.status})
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
