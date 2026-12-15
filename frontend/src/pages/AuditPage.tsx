import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { AuditAPI } from '../services/endpoints';
import { Toast, useToast } from '../components/Toast';
import { useAuthStore } from '../hooks/useAuthStore';
import { ApprovalAuthorityCenter } from '../components/ApprovalAuthorityCenter';
import { AuditSecurityCenter } from '../components/AuditSecurityCenter';

interface AuditLogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  reason?: string | null;
  timestamp: string;
  user?: { email?: string };
}

interface ApprovalRow {
  id: string;
  workflow_type: string;
  entity_type: string;
  entity_id: string;
  submitted_by: string;
  status: string;
  submission_reason?: string | null;
  approval_reason?: string | null;
  submitted_at: string;
  submitted_by_user?: { email?: string };
}

export default function AuditPage() {
  const { user, hasPermission } = useAuthStore();
  const { toasts, addToast, removeToast } = useToast();
  const [tab, setTab] = useUrlTab(['logs', 'approvals'] as const, 'logs');

  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(1);
  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [approvalStatus, setApprovalStatus] = useState('pending');
  const [loadingApprovals, setLoadingApprovals] = useState(false);

  const canReviewApprovals = hasPermission('system_admin', 'view');

  const loadLogs = useCallback(async (page = 1) => {
    setLoadingLogs(true);
    try {
      const res = await AuditAPI.listLogs({
        page,
        limit: 25,
        search: search || undefined,
        entity_type: entityType || undefined,
      });
      setLogs(res.data?.data ?? []);
      setLogsTotal(res.data?.total ?? 0);
      setLogsPage(page);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load audit logs', 'error');
    } finally {
      setLoadingLogs(false);
    }
  }, [search, entityType, addToast]);

  const loadApprovals = useCallback(async () => {
    setLoadingApprovals(true);
    try {
      const res = await AuditAPI.listApprovals({
        page: 1,
        limit: 50,
        status: approvalStatus || undefined,
      });
      setApprovals(res.data?.data ?? []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load approval workflows', 'error');
    } finally {
      setLoadingApprovals(false);
    }
  }, [approvalStatus, addToast]);

  useEffect(() => {
    if (tab === 'logs') {
      void loadLogs(1);
    } else {
      void loadApprovals();
    }
  }, [tab, loadLogs, loadApprovals]);

  const handleReview = async (id: string, decision: 'approve' | 'reject') => {
    const reason = window.prompt(
      decision === 'approve' ? 'Enter approval reason:' : 'Enter rejection reason:',
    );
    if (!reason || !reason.trim()) return;
    try {
      if (decision === 'approve') {
        await AuditAPI.approveWorkflow(id, reason.trim());
        addToast('Approval workflow approved', 'success');
      } else {
        await AuditAPI.rejectWorkflow(id, reason.trim());
        addToast('Approval workflow rejected', 'success');
      }
      await loadApprovals();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to review workflow', 'error');
    }
  };

  return (
    <MainLayout title="Audit & Approvals">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Audit Trail & Approval Workflows</h2>
            <p className="text-sm text-gray-600 mt-1">
              Immutable system activity logs and segregation-of-duties approval queue
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setTab('logs')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                tab === 'logs'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Activity Logs ({logsTotal})
            </button>
            <button
              onClick={() => setTab('approvals')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                tab === 'approvals'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Approval Workflows
            </button>
          </div>
        </div>

        {tab === 'logs' && (
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow p-4 flex flex-wrap gap-3 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-medium text-gray-600 mb-1">Search</label>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Action, entity ID, reason, or user email..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div className="w-48">
                <label className="block text-xs font-medium text-gray-600 mb-1">Entity Type</label>
                <input
                  type="text"
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value)}
                  placeholder="e.g. system_config"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <button
                onClick={() => void loadLogs(1)}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
              >
                Filter
              </button>
            </div>

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Timestamp</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">User</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Action</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Entity</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loadingLogs ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                        Loading audit logs...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                        No audit logs found.
                      </td>
                    </tr>
                  ) : (
                    logs.map((row) => (
                      <tr key={row.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                          {new Date(row.timestamp).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-gray-800">{row.user?.email || 'System'}</td>
                        <td className="px-4 py-3 font-mono text-xs text-indigo-700">{row.action}</td>
                        <td className="px-4 py-3 text-gray-700">
                          {row.entity_type}{' '}
                          <span className="text-xs text-gray-400">({row.entity_id.slice(0, 8)})</span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{row.reason || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {logsTotal > 25 && (
              <div className="flex justify-between items-center text-sm text-gray-600">
                <span>
                  Page {logsPage} of {Math.ceil(logsTotal / 25)} ({logsTotal} total)
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={logsPage <= 1}
                    onClick={() => void loadLogs(logsPage - 1)}
                    className="px-3 py-1 border rounded disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    disabled={logsPage * 25 >= logsTotal}
                    onClick={() => void loadLogs(logsPage + 1)}
                    className="px-3 py-1 border rounded disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {/* M08 Enterprise Audit & Security Management Center */}
            <div className="pt-4 border-t border-gray-200">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-gray-900">
                  M08 – Enterprise Audit &amp; Security Center
                </h3>
                <p className="text-xs text-gray-600">
                  SHA-256 tamper-evident security events, incident management, alert rules, XK315A
                  device security, controlled evidence exports &amp; retention policies
                </p>
              </div>
              <AuditSecurityCenter onNotify={(msg, type) => addToast(msg, type)} />
            </div>
          </div>
        )}

        {tab === 'approvals' && (
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow p-4 flex items-center gap-3">
              <label className="text-sm font-medium text-gray-700">Status:</label>
              <select
                value={approvalStatus}
                onChange={(e) => setApprovalStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Submitted</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Workflow</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Submitted By</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Reason</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loadingApprovals ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        Loading workflows...
                      </td>
                    </tr>
                  ) : approvals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        No approval workflows found.
                      </td>
                    </tr>
                  ) : (
                    approvals.map((wf) => {
                      const isSelf = wf.submitted_by === user?.id;
                      return (
                        <tr key={wf.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                            {new Date(wf.submitted_at).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {wf.workflow_type} ({wf.entity_type})
                          </td>
                          <td className="px-4 py-3 text-gray-700">
                            {wf.submitted_by_user?.email || wf.submitted_by.slice(0, 8)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">
                              {wf.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {wf.approval_reason || wf.submission_reason || '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {wf.status === 'pending' && canReviewApprovals && !isSelf ? (
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => void handleReview(wf.id, 'approve')}
                                  className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => void handleReview(wf.id, 'reject')}
                                  className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : wf.status === 'pending' && isSelf ? (
                              <span className="text-xs text-amber-700">Self-approval blocked (SoD)</span>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* M07 Centralized Approval & Authority Management */}
            <div className="pt-4 border-t border-gray-200">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-gray-900">
                  M07 – Enterprise Approval & Authority Center
                </h3>
                <p className="text-xs text-gray-600">
                  Dynamic authority profiles, anti-splitting limit controls, multi-stage workflows,
                  delegations, emergency post-event reviews &amp; posting separation
                </p>
              </div>
              <ApprovalAuthorityCenter
                currentUserId={user?.id}
                onNotify={(msg, type) => addToast(msg, type)}
              />
            </div>
          </div>
        )}
      </div>

      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </MainLayout>
  );
}
