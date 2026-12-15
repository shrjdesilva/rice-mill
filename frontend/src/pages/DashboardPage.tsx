import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MainLayout from '../components/MainLayout';
import { M10IntelligenceHub } from '../components/M10IntelligenceHub';
import { useAuthStore } from '../hooks/useAuthStore';
import {
  AuditAPI,
  DashboardAPI,
  FinanceAPI,
  HrPlanningAPI,
} from '../services/endpoints';

function formatLkr(value: number): string {
  return `LKR ${Number(value || 0).toLocaleString('en-LK', {
    maximumFractionDigits: 0,
  })}`;
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const hasSystemAdmin = hasPermission('system_admin', 'view');
  const hasOperations = hasPermission('operations_dashboard', 'view');
  const hasFinance = hasPermission('finance', 'view');
  const hasProcurement = hasPermission('procurement', 'view');
  const hasSales = hasPermission('sales', 'view');
  const hasProduction = hasPermission('production', 'view');
  const hasAudit = hasPermission('audit', 'view');

  const [loading, setLoading] = useState(true);
  const [bi, setBi] = useState<any>(null);
  const [sys, setSys] = useState<any>(null);
  const [ops, setOps] = useState<any>(null);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [biRes, sysRes, opsRes, appRes, schRes] = await Promise.all([
          hasFinance ? FinanceAPI.getBiOverview().catch(() => null) : Promise.resolve(null),
          hasSystemAdmin ? DashboardAPI.getSystemOverview().catch(() => null) : Promise.resolve(null),
          hasOperations ? DashboardAPI.getOperationsOverview().catch(() => null) : Promise.resolve(null),
          hasAudit
            ? AuditAPI.listApprovals({ status: 'PENDING', limit: 5 }).catch(() => null)
            : Promise.resolve(null),
          hasProduction ? HrPlanningAPI.listSchedules().catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;
        setBi(biRes?.data ?? null);
        setSys(sysRes?.data?.system ?? null);
        setOps(opsRes?.data ?? null);
        const appItems = Array.isArray(appRes?.data)
          ? appRes.data
          : appRes?.data?.data ?? [];
        setPendingApprovals(appItems);
        setSchedules(Array.isArray(schRes?.data) ? schRes.data.slice(0, 4) : []);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [hasFinance, hasSystemAdmin, hasOperations, hasAudit, hasProduction]);

  if (!hasSystemAdmin && !hasOperations && !hasFinance && !hasProcurement && !hasSales) {
    return (
      <MainLayout title="Executive Command Center">
        <div className="mx-auto max-w-2xl rounded-2xl border border-stone-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-2xl text-amber-700 border border-amber-200">
            🌾
          </div>
          <h2 className="mt-4 text-xl font-bold text-stone-900">
            Workspace access is not configured yet
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            Ask your System Administrator to assign a role and explicit mill access grants.
          </p>
        </div>
      </MainLayout>
    );
  }

  // Real live metrics derived from backend APIs
  const totalBatches = Number(bi?.production?.total_batches ?? 0);
  const completedBatches = Number(bi?.production?.completed_batches ?? 0);
  const totalMilledInputKg = Number(bi?.production?.total_milled_input_kg ?? 0);
  const totalRawRiceKg = Number(bi?.production?.total_raw_rice_output_kg ?? 0);
  const yieldPercent =
    totalMilledInputKg > 0 ? Math.min(100, (totalRawRiceKg / totalMilledInputKg) * 100) : 0;

  const grossSalesLkr = Number(bi?.commercial?.total_invoiced_sales_lkr ?? 0);
  const totalReceivablesLkr = Number(bi?.commercial?.total_receivables_lkr ?? 0);
  const totalPayablesLkr = Number(bi?.procurement?.total_farmer_payable_lkr ?? 0);
  const totalProcuredKg = Number(bi?.procurement?.total_paddy_purchased_kg ?? 0);
  const activeMillsCount = Number(ops?.mills?.length ?? sys?.mills?.active ?? 0);
  const totalPendingCount = Math.max(
    pendingApprovals.length,
    Number(sys?.pendingApprovals ?? 0),
  );

  const maxFinBar = Math.max(grossSalesLkr, totalReceivablesLkr, totalPayablesLkr, 1);

  return (
    <MainLayout title="Executive Command Center">
      <div className="space-y-6">
        {/* Hero Executive Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#032b20] via-[#064e3b] to-[#0a634b] p-6 sm:p-7 text-white shadow-lg shadow-emerald-950/15">
          <div className="absolute right-0 top-0 h-56 w-56 translate-x-12 -translate-y-12 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-300/30 px-3 py-1 text-xs font-semibold text-amber-200">
                <span>✦</span>
                <span>
                  {activeMillsCount > 0
                    ? `${activeMillsCount} Active Mill${activeMillsCount > 1 ? 's' : ''} Online`
                    : 'Multi-Mill Enterprise Scope'}
                </span>
              </div>
              <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
                {user?.first_name || user?.email?.split('@')[0]}
              </h2>
              <p className="mt-1 text-sm text-emerald-100/80 max-w-2xl">
                Real-time operational overview across paddy procurement, milling yield, shop
                credit, and double-entry financial control.
              </p>
            </div>

            {/* Quick Executive Actions */}
            <div className="flex flex-wrap gap-2.5">
              {hasProcurement && (
                <Link
                  to="/procurement"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#03261d] font-bold text-xs sm:text-sm px-4 py-2.5 shadow-sm transition"
                >
                  <span>+</span> Paddy Purchase
                </Link>
              )}
              {hasSales && (
                <Link
                  to="/sales-credit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 backdrop-blur-xs transition"
                >
                  <span>+</span> Sales Order
                </Link>
              )}
              {hasFinance && (
                <Link
                  to="/finance"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-emerald-400/30 text-emerald-50 font-semibold text-xs sm:text-sm px-4 py-2.5 transition"
                >
                  Journal & BI →
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* 6 Live Executive KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <Link
            to="/procurement"
            className="group rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md hover:border-emerald-300 transition border-l-4 border-l-emerald-700"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Paddy Procured
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 text-sm">
                🌾
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-stone-900 tabular-nums">
              {loading ? '—' : `${totalProcuredKg.toLocaleString()} kg`}
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Farmer Payables:{' '}
              <span className="font-semibold text-stone-700">{formatLkr(totalPayablesLkr)}</span>
            </p>
          </Link>

          <Link
            to="/production-batches"
            className="group rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md hover:border-amber-300 transition border-l-4 border-l-amber-500"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Milling Yield & Batches
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 text-sm">
                ⚙️
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold tracking-tight text-stone-900 tabular-nums">
                {loading ? '—' : `${totalMilledInputKg.toLocaleString()} kg`}
              </span>
              {totalMilledInputKg > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  {yieldPercent.toFixed(1)}% yield
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-stone-500">
              {completedBatches} of {totalBatches} batches completed · 60% benchmark
            </p>
          </Link>

          <Link
            to="/sales-credit"
            className="group rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md hover:border-emerald-300 transition border-l-4 border-l-teal-700"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Gross Invoiced Sales
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-800 text-sm">
                🧾
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-stone-900 tabular-nums">
              {loading ? '—' : formatLkr(grossSalesLkr)}
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Receivables:{' '}
              <span className="font-semibold text-amber-700">{formatLkr(totalReceivablesLkr)}</span>
            </p>
          </Link>

          <Link
            to="/audit"
            className="group rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md hover:border-amber-300 transition border-l-4 border-l-amber-600"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Pending SoD Approvals
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-800 text-sm">
                🛡️
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-stone-900 tabular-nums">
              {loading ? '—' : totalPendingCount}
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Enforced segregation of duties across procurement, credit & GL
            </p>
          </Link>

          <Link
            to="/hr-planning"
            className="group rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md hover:border-emerald-300 transition border-l-4 border-l-emerald-600"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Milling Schedules (M21)
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 text-sm">
                📅
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-stone-900 tabular-nums">
              {loading ? '—' : schedules.length}
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Active planned milling shifts & yield variance tracking
            </p>
          </Link>

          <Link
            to="/system-admin"
            className="group rounded-2xl bg-white border border-stone-200/80 p-5 shadow-xs hover:shadow-md hover:border-emerald-300 transition border-l-4 border-l-[#04392c]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Platform & Mills
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-700 text-sm">
                🏭
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold tracking-tight text-stone-900 tabular-nums">
              {loading
                ? '—'
                : `${sys?.mills?.active ?? activeMillsCount} Mills · ${sys?.users?.active ?? 0} Users`}
            </div>
            <p className="mt-1 text-xs text-stone-500">
              {sys?.activePermissions ?? 54} active RBAC permissions · DB Connected
            </p>
          </Link>
        </section>

        {/* Visual Analytics Row */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Milling Efficiency & Upcoming Schedules */}
          <div className="rounded-2xl bg-white border border-stone-200/80 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    Milling Output & 60% Benchmark
                  </h3>
                  <p className="text-xs text-stone-500">
                    Live reconciliation of milled paddy input vs. raw rice output
                  </p>
                </div>
                <Link
                  to="/production-batches"
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                >
                  View Batches →
                </Link>
              </div>

              <div className="space-y-3 bg-[#f7f6f0] rounded-xl p-4 border border-stone-200/60">
                <div className="flex justify-between text-xs font-semibold text-stone-700">
                  <span>Actual Yield Rate</span>
                  <span className="tabular-nums text-emerald-800">
                    {yieldPercent.toFixed(1)}% ({totalRawRiceKg.toLocaleString()} /{' '}
                    {totalMilledInputKg.toLocaleString()} kg)
                  </span>
                </div>
                <div className="relative h-3.5 w-full rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-amber-500 transition-all duration-500"
                    style={{ width: `${Math.max(yieldPercent, totalMilledInputKg > 0 ? 4 : 0)}%` }}
                  />
                  {/* 60% Benchmark Marker */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-stone-900/70"
                    style={{ left: '60%' }}
                    title="60% Planning Benchmark"
                  />
                </div>
                <div className="flex justify-between text-[11px] text-stone-500">
                  <span>0%</span>
                  <span className="font-semibold text-stone-700">60% Planning Benchmark</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Upcoming M21 Schedules */}
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                  Upcoming Production Schedules
                </p>
                <div className="divide-y divide-stone-100">
                  {schedules.map((s) => (
                    <div
                      key={s.id}
                      className="py-2.5 flex items-center justify-between text-sm"
                    >
                      <div>
                        <span className="font-mono text-xs font-bold text-emerald-800 mr-2">
                          {s.schedule_code}
                        </span>
                        <span className="font-medium text-stone-800">{s.paddy_variety}</span>
                        <span className="text-xs text-stone-500 ml-2">
                          ({String(s.schedule_date || '').slice(0, 10)})
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full tabular-nums">
                        {Number(s.planned_input_kg).toLocaleString()} kg in
                      </span>
                    </div>
                  ))}
                  {schedules.length === 0 && (
                    <p className="py-3 text-xs text-stone-400">
                      No milling schedules queued yet. Create one in HR & Production Planning.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Financial Liquidity & Receivables vs Payables */}
          <div className="rounded-2xl bg-white border border-stone-200/80 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    Financial Position Snapshot
                  </h3>
                  <p className="text-xs text-stone-500">
                    Live commercial revenue, shop receivables, and farmer payables
                  </p>
                </div>
                <Link
                  to="/finance"
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                >
                  Open Ledger →
                </Link>
              </div>

              <div className="space-y-4">
                {[
                  {
                    label: 'Gross Invoiced Sales',
                    value: grossSalesLkr,
                    barClass: 'bg-emerald-700',
                  },
                  {
                    label: 'Customer Receivables (AR)',
                    value: totalReceivablesLkr,
                    barClass: 'bg-amber-500',
                  },
                  {
                    label: 'Farmer Payables (AP)',
                    value: totalPayablesLkr,
                    barClass: 'bg-teal-700',
                  },
                ].map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-stone-600">{row.label}</span>
                      <span className="text-stone-900 tabular-nums">{formatLkr(row.value)}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.barClass} transition-all duration-500`}
                        style={{
                          width: `${row.value > 0 ? Math.max(6, (row.value / maxFinBar) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Workspace Switcher */}
              <div className="mt-6 grid grid-cols-2 gap-3 pt-4 border-t border-stone-100">
                {hasOperations && (
                  <Link
                    to="/operations"
                    className="rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50 p-3.5 transition"
                  >
                    <div className="text-xs font-bold text-emerald-900">Mill Operations →</div>
                    <div className="text-[11px] text-emerald-700 mt-0.5">
                      Stock, drying & QC workspace
                    </div>
                  </Link>
                )}
                {hasSystemAdmin && (
                  <Link
                    to="/system-admin"
                    className="rounded-xl border border-amber-200 bg-amber-50/60 hover:bg-amber-50 p-3.5 transition"
                  >
                    <div className="text-xs font-bold text-amber-950">System Admin →</div>
                    <div className="text-[11px] text-amber-800 mt-0.5">
                      Mills, roles & security control
                    </div>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Enterprise Lifecycle Launchpad */}
        <section className="rounded-2xl bg-white border border-stone-200/80 p-6 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-stone-900">Enterprise Lifecycle Modules</h3>
            <p className="text-xs text-stone-500">
              Direct access across the Sri Lankan Rice Mill ERP value chain
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#f7f6f0] border border-stone-200/70 p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                1. Paddy & Farmers
              </div>
              <div className="flex flex-col gap-1.5 text-sm">
                <Link to="/farmers" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Farmers & Farms (M11)
                </Link>
                <Link to="/paddy-pricing" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Varieties & Pricing (M12)
                </Link>
                <Link to="/procurement" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Procurement & Weighbridge
                </Link>
                <Link to="/farmer-settlements" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Farmer Settlements (M16)
                </Link>
              </div>
            </div>

            <div className="rounded-xl bg-[#f7f6f0] border border-stone-200/70 p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                2. Milling & Plant
              </div>
              <div className="flex flex-col gap-1.5 text-sm">
                <Link to="/paddy-inventory" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Paddy Inventory (M18)
                </Link>
                <Link to="/production-batches" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Milling Production (M20)
                </Link>
                <Link to="/drying-costing-byproducts" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Drying, Cost & By-Products
                </Link>
                <Link to="/finished-goods-quality" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Finished Goods & QC
                </Link>
              </div>
            </div>

            <div className="rounded-xl bg-[#f7f6f0] border border-stone-200/70 p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                3. Commercial & Credit
              </div>
              <div className="flex flex-col gap-1.5 text-sm">
                <Link to="/commercial" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Products, Shops & Field
                </Link>
                <Link to="/sales-credit" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Sales, Returns & Credit
                </Link>
                <Link to="/operations-support" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Suppliers, Maint & Util
                </Link>
                <Link to="/hr-planning" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → HR, Payroll & Scheduling
                </Link>
              </div>
            </div>

            <div className="rounded-xl bg-[#f7f6f0] border border-stone-200/70 p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-stone-700">
                4. Finance & Governance
              </div>
              <div className="flex flex-col gap-1.5 text-sm">
                <Link to="/finance" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Double-Entry GL & BI (M36)
                </Link>
                <Link to="/audit" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Audit & Approvals (M07–M08)
                </Link>
                <Link to="/roles" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Roles & Permissions (M06)
                </Link>
                <Link to="/user-access" className="text-stone-700 hover:text-emerald-800 font-medium">
                  → Users & Delegations (M05)
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* M10 Management Intelligence, Mill Comparison & Notification Centre */}
        <M10IntelligenceHub />
      </div>
    </MainLayout>
  );
}
