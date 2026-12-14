import { useEffect, useMemo, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { DashboardAPI } from '../services/endpoints';

interface OperationsOverview {
  scopeConfigured: boolean;
  mills: Array<{ id: string; name: string; status: string }>;
  metrics: null | {
    paddyInventoryKg: {
      companyOwned: number;
      customerOwned: number;
      quarantine: number;
      rejected: number;
    };
    finishedGoodsKg: {
      companyOwnedReleased: number;
      customerOwnedReleased: number;
      quarantine: number;
    };
    production: {
      activeBatches: number;
      completedBatches: number;
      outputTodayKg: number;
      outputThisMonthKg: number;
    };
    pendingVariances: number;
  };
}

const quantity = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function MetricCard({ label, value, unit }: { label: string; value: number; unit?: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        {quantity.format(value)}{unit ? <span className="ml-1 text-base font-medium text-slate-500">{unit}</span> : null}
      </p>
    </article>
  );
}

export default function OperationsDashboardPage() {
  const [overview, setOverview] = useState<OperationsOverview | null>(null);
  const [selectedMillId, setSelectedMillId] = useState(
    () => localStorage.getItem('selected_mill_id') || '',
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    DashboardAPI.getOperationsOverview()
      .then((response) => {
        if (!active) return;
        const data = response.data as OperationsOverview;
        setOverview(data);
        const savedMill = localStorage.getItem('selected_mill_id');
        if (!data.mills.some((mill) => mill.id === savedMill)) {
          const firstMill = data.mills[0]?.id || '';
          setSelectedMillId(firstMill);
          if (firstMill) localStorage.setItem('selected_mill_id', firstMill);
          else localStorage.removeItem('selected_mill_id');
        }
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : 'Unable to load operations data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const millNames = useMemo(
    () => overview?.mills.filter((mill) => mill.id === selectedMillId).map((mill) => mill.name) ?? [],
    [overview, selectedMillId],
  );

  const setMill = (millId: string) => {
    setSelectedMillId(millId);
    if (millId) localStorage.setItem('selected_mill_id', millId);
    else localStorage.removeItem('selected_mill_id');
  };

  const metrics = overview?.metrics;

  return (
    <MainLayout title="Business Operations">
      <div className="space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">Business operations</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900">Mill Operations</h2>
            <p className="mt-1 text-sm text-slate-600">Inventory and production totals are limited to mills explicitly assigned to your account.</p>
          </div>
          {overview && overview.mills.length > 0 && (
            <label className="min-w-60 text-sm font-medium text-slate-700">
              Active mill for operational pages
              <select
                value={selectedMillId}
                onChange={(event) => setMill(event.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                {overview.mills.map((mill) => <option key={mill.id} value={mill.id}>{mill.name}</option>)}
              </select>
            </label>
          )}
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-slate-600">Loading verified mill data…</div>
        ) : !overview?.scopeConfigured ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h3 className="text-lg font-semibold text-slate-900">No mill access configured</h3>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">An administrator must grant access to one or more mills before operations data can be viewed. No totals are shown until a grant exists.</p>
          </div>
        ) : metrics ? (
          <>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              Showing authorized mills: {overview.mills.map((mill) => mill.name).join(', ')}
              {millNames.length > 0 && <span className="ml-2 text-emerald-800">· Selected: {millNames[0]}</span>}
            </div>
            <section aria-label="Operations metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Company-owned paddy" value={metrics.paddyInventoryKg.companyOwned} unit="kg" />
              <MetricCard label="Customer-owned paddy" value={metrics.paddyInventoryKg.customerOwned} unit="kg" />
              <MetricCard label="Paddy in quarantine" value={metrics.paddyInventoryKg.quarantine} unit="kg" />
              <MetricCard label="Rejected paddy" value={metrics.paddyInventoryKg.rejected} unit="kg" />
              <MetricCard label="Company released finished goods" value={metrics.finishedGoodsKg.companyOwnedReleased} unit="kg" />
              <MetricCard label="Customer released finished goods" value={metrics.finishedGoodsKg.customerOwnedReleased} unit="kg" />
              <MetricCard label="Finished goods in quarantine" value={metrics.finishedGoodsKg.quarantine} unit="kg" />
              <MetricCard label="Active production batches" value={metrics.production.activeBatches} />
              <MetricCard label="Completed batches" value={metrics.production.completedBatches} />
              <MetricCard label="Production output today" value={metrics.production.outputTodayKg} unit="kg" />
              <MetricCard label="Production output this month" value={metrics.production.outputThisMonthKg} unit="kg" />
              <MetricCard label="Variances pending review" value={metrics.pendingVariances} />
            </section>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
              <h3 className="font-semibold text-amber-950">Other business areas</h3>
              <p className="mt-1 text-sm text-amber-900">Procurement, sales, and finance data are not available because those modules are not configured. This dashboard does not estimate or substitute those figures.</p>
            </div>
          </>
        ) : null}
      </div>
    </MainLayout>
  );
}
