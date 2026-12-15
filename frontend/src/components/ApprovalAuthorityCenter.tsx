import { useCallback, useEffect, useState } from 'react';
import { DashboardAPI, M07ApprovalAPI } from '../services/endpoints';

interface Props {
  currentUserId?: string;
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

export function ApprovalAuthorityCenter({ currentUserId, onNotify }: Props) {
  const [subTab, setSubTab] = useState<
    'inbox' | 'authorities' | 'workflows' | 'delegations' | 'emergency' | 'audit'
  >('inbox');
  const [dash, setDash] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [authForm, setAuthForm] = useState({
    user_id: '',
    transaction_category: 'M13',
    transaction_type: 'PADDY_PURCHASE',
    max_amount: '500000',
    daily_limit: '1500000',
    reason: '',
  });

  const [reqForm, setReqForm] = useState({
    module_code: 'M13',
    transaction_type: 'PADDY_PURCHASE',
    entity_type: 'PADDY_PURCHASE',
    entity_id: 'REF-001',
    commitment_ref: '',
    amount: '250000',
    submission_reason: '',
  });

  const [emgForm, setEmgForm] = useState({
    emergency_category: 'EQUIPMENT_BREAKDOWN',
    transaction_ref: '',
    amount: '75000',
    emergency_reason: '',
    evidence_note: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, uRes] = await Promise.all([
        M07ApprovalAPI.getDashboard().catch(() => ({ data: null })),
        DashboardAPI.listAdminUsers().catch(() => ({ data: [] })),
      ]);
      setDash(dRes.data);
      setUsers(Array.isArray(uRes.data) ? uRes.data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateAuthority = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M07ApprovalAPI.createAuthority({
        ...authForm,
        max_amount: Number(authForm.max_amount),
        daily_limit: authForm.daily_limit ? Number(authForm.daily_limit) : undefined,
      });
      onNotify('Approval authority profile created', 'success');
      setAuthForm((f) => ({ ...f, reason: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to create authority profile', 'error');
    }
  };

  const handleSeedWorkflows = async () => {
    try {
      const res = await M07ApprovalAPI.seedWorkflows();
      onNotify(`Seeded ${res.data?.created ?? 0} Rice Mill ERP workflows (M13–M36)`, 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to seed workflows', 'error');
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M07ApprovalAPI.submitRequest({
        ...reqForm,
        commitment_ref: reqForm.commitment_ref.trim() || undefined,
        amount: Number(reqForm.amount),
      });
      onNotify('Approval request submitted into M07 workflow', 'success');
      setReqForm((f) => ({ ...f, submission_reason: '', commitment_ref: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to submit request', 'error');
    }
  };

  const handleDecide = async (id: string, action: string) => {
    const comment = window.prompt(`Enter ${action} comment/reason:`);
    if (!comment || !comment.trim()) return;
    try {
      await M07ApprovalAPI.decideRequest(id, { action, comment: comment.trim() });
      onNotify(`Action ${action} recorded`, 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || `Failed to execute ${action}`, 'error');
    }
  };

  const handleMarkPosted = async (id: string) => {
    try {
      await M07ApprovalAPI.markPosted(id, 'Authorized posting completed');
      onNotify('Request marked POSTED (duplicate posting locked)', 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to mark posted', 'error');
    }
  };

  const handleRecordEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M07ApprovalAPI.recordEmergency({
        ...emgForm,
        amount: Number(emgForm.amount),
      });
      onNotify('Emergency approval recorded — pending independent post-event review', 'success');
      setEmgForm((f) => ({ ...f, transaction_ref: '', emergency_reason: '', evidence_note: '' }));
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to record emergency approval', 'error');
    }
  };

  const handleReviewEmergency = async (id: string, status: 'REVIEWED' | 'FLAGGED') => {
    const notes = window.prompt(`Enter post-event review notes (${status}):`);
    if (!notes || !notes.trim()) return;
    try {
      await M07ApprovalAPI.reviewEmergency(id, {
        post_review_status: status,
        review_notes: notes.trim(),
      });
      onNotify(`Emergency approval marked ${status}`, 'success');
      await loadAll();
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to review emergency approval', 'error');
    }
  };

  const s = dash?.summary || {};

  return (
    <div className="space-y-5">
      {/* KPI Dashboard Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Pending Requests</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{s.pending_requests ?? 0}</div>
          <div className="text-[11px] text-gray-500 mt-0.5">
            LKR {Number(s.pending_amount_lkr ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Posting Pending</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{s.posting_pending ?? 0}</div>
          <div className="text-[11px] text-gray-500 mt-0.5">Approved, awaiting posting</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Authority Profiles</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">{s.active_authorities ?? 0}</div>
          <div className="text-[11px] text-gray-500 mt-0.5">Explicit limits configured</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Active Workflows</div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">{s.active_workflows ?? 0}</div>
          <div className="text-[11px] text-gray-500 mt-0.5">Versioned M13–M36 rules</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-gray-500 uppercase">Emergency Review</div>
          <div className="text-2xl font-bold text-red-600 mt-1">
            {s.emergency_pending_review ?? 0}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Post-event audit queue</div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {(
          [
            ['inbox', 'Approval Inbox & Requests'],
            ['authorities', 'Authority Profiles & Limits'],
            ['workflows', 'Workflow Builder (M13–M36)'],
            ['delegations', 'Authority Delegations'],
            ['emergency', 'Emergency Approvals'],
            ['audit', 'Approval Audit Trail'],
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
          Loading M07 Approval & Authority Engine...
        </div>
      ) : null}

      {/* 1. Approval Inbox & Submit Request */}
      {subTab === 'inbox' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitRequest}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Module</label>
              <select
                value={reqForm.module_code}
                onChange={(e) => setReqForm({ ...reqForm, module_code: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {['M13', 'M16', 'M17', 'M20', 'M24', 'M25', 'M26', 'M35', 'M36'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Transaction Type
              </label>
              <input
                value={reqForm.transaction_type}
                onChange={(e) => setReqForm({ ...reqForm, transaction_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Amount (LKR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={reqForm.amount}
                onChange={(e) => setReqForm({ ...reqForm, amount: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Commitment Ref (Anti-Split)
              </label>
              <input
                placeholder="Optional PO/Batch ref"
                value={reqForm.commitment_ref}
                onChange={(e) => setReqForm({ ...reqForm, commitment_ref: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Reason</label>
              <input
                placeholder="Business justification"
                value={reqForm.submission_reason}
                onChange={(e) => setReqForm({ ...reqForm, submission_reason: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              + Submit Request
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Request #</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Module / Type</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Amount</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Stage</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Reason</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.requests || []).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                      No M07 approval requests yet. Submit one above to test multi-stage routing.
                    </td>
                  </tr>
                ) : (
                  (dash?.requests || []).map((r: any) => {
                    const isSelf = r.submitted_by_user_id === currentUserId;
                    return (
                      <tr key={r.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2.5 font-mono font-semibold text-gray-900">
                          {r.request_no}
                        </td>
                        <td className="px-3 py-2.5 text-gray-700">
                          <span className="font-semibold text-emerald-800">{r.module_code}</span> ·{' '}
                          {r.transaction_type}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-gray-900">
                          {r.currency} {Number(r.amount).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-gray-600">
                          Stage {r.current_stage} / {r.total_stages}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-800">
                            {r.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-gray-600 max-w-xs truncate">
                          {r.submission_reason}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                          {['PENDING', 'PARTIALLY_APPROVED'].includes(r.status) && !isSelf && (
                            <>
                              <button
                                onClick={() => void handleDecide(r.id, 'APPROVE')}
                                className="px-2 py-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => void handleDecide(r.id, 'RETURN_FOR_CORRECTION')}
                                className="px-2 py-1 bg-amber-600 text-white rounded hover:bg-amber-700"
                              >
                                Return
                              </button>
                              <button
                                onClick={() => void handleDecide(r.id, 'REJECT')}
                                className="px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {['PENDING', 'PARTIALLY_APPROVED'].includes(r.status) && isSelf && (
                            <span className="text-amber-700 font-medium">Self-approval blocked</span>
                          )}
                          {r.status === 'POSTING_PENDING' && (
                            <button
                              onClick={() => void handleMarkPosted(r.id)}
                              className="px-2 py-1 bg-blue-700 text-white rounded hover:bg-blue-800"
                            >
                              Mark Posted
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Authority Profiles & Limits */}
      {subTab === 'authorities' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateAuthority}
            className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">User / Approver</label>
              <select
                value={authForm.user_id}
                onChange={(e) => setAuthForm({ ...authForm, user_id: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              >
                <option value="">Select user...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.email}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Module Category</label>
              <input
                value={authForm.transaction_category}
                onChange={(e) => setAuthForm({ ...authForm, transaction_category: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Max Amount (LKR)</label>
              <input
                type="number"
                value={authForm.max_amount}
                onChange={(e) => setAuthForm({ ...authForm, max_amount: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Daily Limit (LKR)</label>
              <input
                type="number"
                value={authForm.daily_limit}
                onChange={(e) => setAuthForm({ ...authForm, daily_limit: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Reason</label>
              <input
                placeholder="Board / AGM delegation ref"
                value={authForm.reason}
                onChange={(e) => setAuthForm({ ...authForm, reason: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              + Grant Authority
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Code</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Category / Type</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Max Amount</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Daily Limit</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.authorities || []).map((a: any) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2.5 font-mono font-semibold">{a.authority_code}</td>
                    <td className="px-3 py-2.5">
                      {a.transaction_category} / {a.transaction_type}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">
                      {a.currency} {Number(a.max_amount).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {a.daily_limit ? `${a.currency} ${Number(a.daily_limit).toLocaleString()}` : '—'}
                    </td>
                    <td className="px-3 py-2.5">{a.status}</td>
                    <td className="px-3 py-2.5 text-gray-600">{a.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Workflow Builder */}
      {subTab === 'workflows' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Reusable Rice Mill ERP Approval Workflows (M13 – M36)
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                Versioned multi-stage workflows; submitted requests snapshot their historical version.
              </p>
            </div>
            <button
              onClick={() => void handleSeedWorkflows()}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Seed 9 Default ERP Workflows
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(dash?.workflows || []).map((w: any) => (
              <div key={w.id} className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                    {w.module_code} · v{w.version_no}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-500">{w.routing_mode}</span>
                </div>
                <div className="font-bold text-sm text-gray-900 mt-2">{w.name}</div>
                <div className="text-xs text-gray-500 mt-1 font-mono">{w.workflow_code}</div>
                <div className="text-xs text-gray-600 mt-2">
                  Timeout: <strong>{w.timeout_hours}h</strong> · Escalate to:{' '}
                  <strong>{w.escalation_role || 'AGM'}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Delegations */}
      {subTab === 'delegations' && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-sm font-bold text-gray-900 mb-3">
            Active & Pending Acting Authority Delegations
          </h3>
          {(dash?.delegations || []).length === 0 ? (
            <p className="text-xs text-gray-500">
              No authority delegations recorded. Delegations require SoD approval and expire automatically.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {(dash?.delegations || []).map((d: any) => (
                <div key={d.id} className="border rounded-lg p-3 flex justify-between items-center">
                  <div>
                    <div className="font-semibold text-gray-900">
                      Category: {d.transaction_category} · Status: {d.status}
                    </div>
                    <div className="text-gray-600">
                      Expires: {new Date(d.expires_at).toLocaleString()} · Reason: {d.reason}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. Emergency Approvals */}
      {subTab === 'emergency' && (
        <div className="space-y-4">
          <form
            onSubmit={handleRecordEmergency}
            className="bg-white border border-red-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Category</label>
              <select
                value={emgForm.emergency_category}
                onChange={(e) => setEmgForm({ ...emgForm, emergency_category: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {[
                  'URGENT_PADDY_PROCUREMENT',
                  'EQUIPMENT_BREAKDOWN',
                  'EMERGENCY_REPAIR',
                  'URGENT_TRANSPORT',
                  'CRITICAL_INVENTORY',
                  'EMERGENCY_PAYMENT',
                  'PRODUCTION_SHUTDOWN',
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Transaction Ref</label>
              <input
                placeholder="e.g. BRK-2026-04"
                value={emgForm.transaction_ref}
                onChange={(e) => setEmgForm({ ...emgForm, transaction_ref: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Amount (LKR)</label>
              <input
                type="number"
                value={emgForm.amount}
                onChange={(e) => setEmgForm({ ...emgForm, amount: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Emergency Reason</label>
              <input
                placeholder="Urgent breakdown / stop-loss reason"
                value={emgForm.emergency_reason}
                onChange={(e) => setEmgForm({ ...emgForm, emergency_reason: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-2.5 py-2 text-xs"
                required
              />
            </div>
            <button
              type="submit"
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
            >
              Record Emergency
            </button>
          </form>

          <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Ref</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Category</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Amount</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Post-Review</th>
                  <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Reason</th>
                  <th className="px-3 py-2.5 text-right font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dash?.emergencies || []).map((em: any) => (
                  <tr key={em.id}>
                    <td className="px-3 py-2.5 font-mono font-semibold">{em.transaction_ref}</td>
                    <td className="px-3 py-2.5">{em.emergency_category}</td>
                    <td className="px-3 py-2.5 text-right font-semibold">
                      LKR {Number(em.amount).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5">{em.post_review_status}</td>
                    <td className="px-3 py-2.5 text-gray-600">{em.emergency_reason}</td>
                    <td className="px-3 py-2.5 text-right space-x-1">
                      {em.post_review_status === 'PENDING_REVIEW' &&
                        em.authorized_by !== currentUserId && (
                          <>
                            <button
                              onClick={() => void handleReviewEmergency(em.id, 'REVIEWED')}
                              className="px-2 py-1 bg-emerald-600 text-white rounded"
                            >
                              Verify
                            </button>
                            <button
                              onClick={() => void handleReviewEmergency(em.id, 'FLAGGED')}
                              className="px-2 py-1 bg-red-600 text-white rounded"
                            >
                              Flag
                            </button>
                          </>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Approval Audit Trail */}
      {subTab === 'audit' && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Timestamp</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Action</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Target</th>
                <th className="px-3 py-2.5 text-left font-semibold text-gray-700">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(dash?.audit_logs || []).map((l: any) => (
                <tr key={l.id}>
                  <td className="px-3 py-2.5 whitespace-nowrap text-gray-600">
                    {new Date(l.created_at).toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-emerald-800">{l.action}</td>
                  <td className="px-3 py-2.5 font-mono text-gray-700">{l.target_type}</td>
                  <td className="px-3 py-2.5 text-gray-600">{l.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
