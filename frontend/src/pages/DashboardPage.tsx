import { Link } from 'react-router-dom';
import MainLayout from '../components/MainLayout';
import { useAuthStore } from '../hooks/useAuthStore';

export default function DashboardPage() {
  const hasSystemAdmin = useAuthStore((state) => state.hasPermission('system_admin', 'view'));
  const hasOperations = useAuthStore((state) => state.hasPermission('operations_dashboard', 'view'));

  if (!hasSystemAdmin && !hasOperations) {
    return (
      <MainLayout title="Dashboard">
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl" aria-hidden="true">⌂</div>
          <h2 className="mt-4 text-xl font-semibold text-slate-900">Dashboard access is not configured</h2>
          <p className="mt-2 text-sm text-slate-600">Ask your system administrator to assign an appropriate role and, for operations access, explicit mill grants.</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Rice Mill ERP">
      <div className="mx-auto max-w-5xl">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-indigo-700">Workspace</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Choose a dashboard</h2>
          <p className="mt-2 text-slate-600">Administration and mill operations use separate, permission-scoped views.</p>
        </div>
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          {hasSystemAdmin && (
            <Link to="/system-admin" className="group rounded-xl border border-indigo-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-50 text-xl text-indigo-800" aria-hidden="true">⚙</span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">System Administration</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Manage platform-wide settings, roles, users, and explicit mill access grants.</p>
              <span className="mt-5 inline-block text-sm font-semibold text-indigo-700 group-hover:text-indigo-900">Open administration →</span>
            </Link>
          )}
          {hasOperations && (
            <Link to="/operations" className="group rounded-xl border border-emerald-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-xl text-emerald-800" aria-hidden="true">▦</span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Business Operations</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Review inventory, production, quality, and variance figures only for assigned mills.</p>
              <span className="mt-5 inline-block text-sm font-semibold text-emerald-700 group-hover:text-emerald-900">Open operations →</span>
            </Link>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
