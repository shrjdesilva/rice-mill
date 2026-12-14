import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Toast, useToast } from '../components/Toast';
import { M02MillBranchAPI, M03WarehouseAPI } from '../services/endpoints';

export default function WarehousesBranchesPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [tab, setTab] = useState<'locations' | 'transfers' | 'audits'>('locations');

  const [dash, setDash] = useState<any>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedWhId, setSelectedWhId] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);

  const [whForm, setWhForm] = useState({
    branch_id: '',
    name: '',
    warehouse_type: 'PADDY',
    capacity_kg: '250000',
    ownership_policy: 'SEGREGATED',
    manager_name: '',
  });

  const [zoneForm, setZoneForm] = useState({
    zone_code: '',
    name: '',
    zone_type: 'PADDY',
    ownership_restriction: 'COMPANY_OWNED_ONLY',
    capacity_kg: '50000',
  });

  const [binForm, setBinForm] = useState({
    zone_id: '',
    bin_code: '',
    label: '',
    capacity_kg: '10000',
  });

  const [trfForm, setTrfForm] = useState({
    source_warehouse_id: '',
    dest_warehouse_id: '',
    item_description: '',
    ownership_type: 'COMPANY_OWNED',
    quantity_kg: '',
  });

  const [auditForm, setAuditForm] = useState({
    warehouse_id: '',
    audit_date: '2026-12-15',
    book_quantity_kg: '',
    physical_quantity_kg: '',
    findings: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [dRes, bRes] = await Promise.all([
        M03WarehouseAPI.getDashboard().catch(() => ({ data: null })),
        M02MillBranchAPI.getDashboard().catch(() => ({ data: { branches: [] } })),
      ]);
      setDash(dRes.data);
      const brList = Array.isArray(bRes.data?.branches) ? bRes.data.branches : [];
      setBranches(brList);
      const whs = dRes.data?.warehouses ?? [];
      if (!selectedWhId && whs.length > 0) {
        setSelectedWhId(whs[0].id);
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load M03 warehouses', 'error');
    }
  }, [selectedWhId, addToast]);

  const loadProfile = useCallback(
    async (whId: string) => {
      try {
        const res = await M03WarehouseAPI.getProfile(whId);
        setProfile(res.data);
      } catch (err: any) {
        addToast(err.response?.data?.message || 'Failed to load warehouse profile', 'error');
      }
    },
    [addToast],
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (selectedWhId) {
      void loadProfile(selectedWhId);
    }
  }, [selectedWhId, loadProfile]);

  const warehouses = dash?.warehouses ?? [];
  const transfers = dash?.transfers ?? [];
  const audits = dash?.audits ?? [];

  return (
    <MainLayout title="M03 – Warehouse & Location Management">
      <div className="space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            ['Warehouses', dash?.summary?.total_warehouses ?? 0, 'border-l-emerald-700'],
            ['Stock Zones', dash?.summary?.total_zones ?? 0, 'border-l-emerald-500'],
            ['Storage Bins', dash?.summary?.total_bins ?? 0, 'border-l-amber-500'],
            ['Quarantine Zones', dash?.summary?.quarantine_zones ?? 0, 'border-l-red-500'],
            ['Capacity Used', `${dash?.summary?.utilization_pct ?? 0}%`, 'border-l-teal-700'],
          ].map(([label, val, border]) => (
            <div
              key={String(label)}
              className={`bg-white rounded-xl border border-stone-200 p-4 shadow-xs border-l-4 ${border}`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                {label}
              </div>
              <div className="mt-1 text-2xl font-extrabold text-stone-900 tabular-nums">{val}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 bg-white rounded-xl border border-stone-200 p-3 shadow-xs">
          {(
            [
              ['locations', `Warehouses, Zones & Bins (${warehouses.length})`],
              ['transfers', `Warehouse Transfers (${transfers.length})`],
              ['audits', `Warehouse Audits (${audits.length})`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                tab === k
                  ? 'bg-emerald-800 text-amber-50'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'locations' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await M03WarehouseAPI.registerWarehouse({
                    ...whForm,
                    capacity_kg: Number(whForm.capacity_kg),
                  });
                  addToast('Warehouse registered', 'success');
                  setWhForm((p) => ({ ...p, name: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Registration failed', 'error');
                }
              }}
              className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <select
                required
                value={whForm.branch_id}
                onChange={(e) => setWhForm((p) => ({ ...p, branch_id: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="">Parent Branch *</option>
                {branches.map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={whForm.name}
                onChange={(e) => setWhForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Warehouse Name *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <select
                value={whForm.warehouse_type}
                onChange={(e) => setWhForm((p) => ({ ...p, warehouse_type: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="PADDY">Paddy</option>
                <option value="FINISHED_RICE">Finished Rice</option>
                <option value="BY_PRODUCTS">By-Products</option>
                <option value="PACKAGING_MATERIALS">Packaging Materials</option>
                <option value="SPARE_PARTS">Spare Parts</option>
                <option value="QUARANTINE">Quarantine</option>
              </select>
              <input
                type="number"
                required
                value={whForm.capacity_kg}
                onChange={(e) => setWhForm((p) => ({ ...p, capacity_kg: e.target.value }))}
                placeholder="Capacity kg *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <select
                value={whForm.ownership_policy}
                onChange={(e) => setWhForm((p) => ({ ...p, ownership_policy: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="SEGREGATED">Segregated Zones</option>
                <option value="COMPANY_ONLY">Company-Owned Only</option>
                <option value="CUSTOMER_ONLY">Customer-Owned Only</option>
              </select>
              <button
                type="submit"
                className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
              >
                + Register Warehouse
              </button>
            </form>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-4 bg-white rounded-xl border border-stone-200 p-4 shadow-xs divide-y">
                {warehouses.map((w: any) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWhId(w.id)}
                    className={`w-full text-left p-3 rounded-lg transition ${
                      w.id === selectedWhId ? 'bg-emerald-50 border border-emerald-200' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex justify-between">
                      <span className="font-mono text-xs font-bold text-emerald-800">
                        {w.warehouse_code || 'WH'}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-100">
                        {w.warehouse_type}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-stone-900 mt-1">{w.name}</div>
                    <div className="text-xs text-stone-500">
                      Policy: {w.ownership_policy} · Cap: {Number(w.capacity_kg || 0).toLocaleString()} kg
                    </div>
                  </button>
                ))}
              </div>

              <div className="xl:col-span-8 bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-5">
                {profile ? (
                  <>
                    <div>
                      <h3 className="text-lg font-bold text-stone-900">
                        {profile.warehouse.warehouse_code} · {profile.warehouse.name}
                      </h3>
                      <p className="text-xs text-stone-500">
                        {profile.warehouse.warehouse_type} · Ownership Policy:{' '}
                        <strong>{profile.warehouse.ownership_policy}</strong>
                      </p>
                    </div>

                    {/* Zones */}
                    <div className="space-y-2">
                      <h4 className="font-bold text-xs uppercase text-stone-500">
                        Stock Zones ({profile.zones.length})
                      </h4>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          try {
                            await M03WarehouseAPI.createZone(profile.warehouse.id, {
                              ...zoneForm,
                              capacity_kg: Number(zoneForm.capacity_kg),
                            });
                            addToast('Stock zone added', 'success');
                            setZoneForm((p) => ({ ...p, zone_code: '', name: '' }));
                            await loadProfile(profile.warehouse.id);
                          } catch (err: any) {
                            addToast(err.response?.data?.message || 'Failed to add zone', 'error');
                          }
                        }}
                        className="grid grid-cols-2 md:grid-cols-5 gap-2"
                      >
                        <input
                          required
                          value={zoneForm.zone_code}
                          onChange={(e) => setZoneForm((p) => ({ ...p, zone_code: e.target.value }))}
                          placeholder="Zone Code *"
                          className="px-2 py-1.5 border rounded text-xs"
                        />
                        <input
                          required
                          value={zoneForm.name}
                          onChange={(e) => setZoneForm((p) => ({ ...p, name: e.target.value }))}
                          placeholder="Zone Name *"
                          className="px-2 py-1.5 border rounded text-xs"
                        />
                        <select
                          value={zoneForm.zone_type}
                          onChange={(e) => setZoneForm((p) => ({ ...p, zone_type: e.target.value }))}
                          className="px-2 py-1.5 border rounded text-xs"
                        >
                          <option value="PADDY">Paddy</option>
                          <option value="FINISHED_RICE">Finished Rice</option>
                          <option value="QUARANTINE">Quarantine</option>
                          <option value="BY_PRODUCTS">By-Products</option>
                          <option value="PACKAGING">Packaging</option>
                        </select>
                        <select
                          value={zoneForm.ownership_restriction}
                          onChange={(e) =>
                            setZoneForm((p) => ({ ...p, ownership_restriction: e.target.value }))
                          }
                          className="px-2 py-1.5 border rounded text-xs"
                        >
                          <option value="COMPANY_OWNED_ONLY">Company-Owned Only</option>
                          <option value="CUSTOMER_OWNED_ONLY">Customer-Owned Only</option>
                          <option value="ANY">Any</option>
                        </select>
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-emerald-700 text-white rounded text-xs font-semibold"
                        >
                          + Add Zone
                        </button>
                      </form>
                      <div className="flex flex-wrap gap-2">
                        {profile.zones.map((z: any) => (
                          <span
                            key={z.id}
                            className={`px-2.5 py-1 rounded-lg border text-xs ${
                              z.is_quarantine
                                ? 'bg-red-50 border-red-200 text-red-900'
                                : 'bg-[#f7f6f0] border-stone-200'
                            }`}
                          >
                            <strong>{z.zone_code}</strong> · {z.name} ({z.ownership_restriction})
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Bins */}
                    <div className="space-y-2 pt-2 border-t">
                      <h4 className="font-bold text-xs uppercase text-stone-500">
                        Storage Bins ({profile.bins.length})
                      </h4>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          try {
                            await M03WarehouseAPI.createBin(profile.warehouse.id, {
                              ...binForm,
                              capacity_kg: Number(binForm.capacity_kg),
                            });
                            addToast('Storage bin added', 'success');
                            setBinForm((p) => ({ ...p, bin_code: '', label: '' }));
                            await loadProfile(profile.warehouse.id);
                          } catch (err: any) {
                            addToast(err.response?.data?.message || 'Failed to add bin', 'error');
                          }
                        }}
                        className="grid grid-cols-2 md:grid-cols-5 gap-2"
                      >
                        <select
                          required
                          value={binForm.zone_id}
                          onChange={(e) => setBinForm((p) => ({ ...p, zone_id: e.target.value }))}
                          className="px-2 py-1.5 border rounded text-xs"
                        >
                          <option value="">Select Zone *</option>
                          {profile.zones.map((z: any) => (
                            <option key={z.id} value={z.id}>
                              {z.zone_code} — {z.name}
                            </option>
                          ))}
                        </select>
                        <input
                          required
                          value={binForm.bin_code}
                          onChange={(e) => setBinForm((p) => ({ ...p, bin_code: e.target.value }))}
                          placeholder="Bin Code (A-01) *"
                          className="px-2 py-1.5 border rounded text-xs"
                        />
                        <input
                          required
                          value={binForm.label}
                          onChange={(e) => setBinForm((p) => ({ ...p, label: e.target.value }))}
                          placeholder="Label *"
                          className="px-2 py-1.5 border rounded text-xs"
                        />
                        <input
                          type="number"
                          required
                          value={binForm.capacity_kg}
                          onChange={(e) => setBinForm((p) => ({ ...p, capacity_kg: e.target.value }))}
                          placeholder="Cap kg *"
                          className="px-2 py-1.5 border rounded text-xs"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-amber-600 text-white rounded text-xs font-semibold"
                        >
                          + Add Bin
                        </button>
                      </form>
                      <div className="flex flex-wrap gap-2">
                        {profile.bins.map((b: any) => (
                          <span
                            key={b.id}
                            className="px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-xs"
                          >
                            <strong>{b.bin_code}</strong> ({b.occupied_kg}/{b.capacity_kg} kg · {b.status})
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-stone-500 py-8 text-center">Select a warehouse to manage zones & bins.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'transfers' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await M03WarehouseAPI.createTransfer({
                    ...trfForm,
                    quantity_kg: Number(trfForm.quantity_kg),
                  });
                  addToast('Warehouse transfer requested (pending SoD approval)', 'success');
                  setTrfForm((p) => ({ ...p, item_description: '', quantity_kg: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Transfer failed', 'error');
                }
              }}
              className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <select
                required
                value={trfForm.source_warehouse_id}
                onChange={(e) => setTrfForm((p) => ({ ...p, source_warehouse_id: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="">Source Warehouse *</option>
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <select
                required
                value={trfForm.dest_warehouse_id}
                onChange={(e) => setTrfForm((p) => ({ ...p, dest_warehouse_id: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="">Dest Warehouse *</option>
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={trfForm.item_description}
                onChange={(e) => setTrfForm((p) => ({ ...p, item_description: e.target.value }))}
                placeholder="Item *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <select
                value={trfForm.ownership_type}
                onChange={(e) => setTrfForm((p) => ({ ...p, ownership_type: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="COMPANY_OWNED">Company-Owned</option>
                <option value="CUSTOMER_OWNED">Customer-Owned</option>
              </select>
              <input
                type="number"
                required
                value={trfForm.quantity_kg}
                onChange={(e) => setTrfForm((p) => ({ ...p, quantity_kg: e.target.value }))}
                placeholder="Qty kg *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
              >
                + Transfer
              </button>
            </form>

            <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
              <ul className="divide-y text-sm">
                {transfers.map((t: any) => (
                  <li key={t.id} className="py-2 flex items-center justify-between">
                    <span>
                      <strong className="font-mono text-xs text-emerald-800 mr-2">{t.transfer_code}</strong>
                      {t.item_description} ({t.quantity_kg} kg · {t.ownership_type})
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{t.status}</span>
                      {t.status === 'PENDING_APPROVAL' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await M03WarehouseAPI.approveTransfer(t.id);
                              addToast(`${t.transfer_code} approved`, 'success');
                              await loadAll();
                            } catch (err: any) {
                              addToast(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-emerald-700 text-white rounded"
                        >
                          Approve
                        </button>
                      )}
                    </span>
                  </li>
                ))}
                {transfers.length === 0 && (
                  <li className="py-4 text-stone-500 text-xs">No warehouse transfers recorded yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}

        {tab === 'audits' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await M03WarehouseAPI.recordAudit(auditForm.warehouse_id, {
                    audit_date: auditForm.audit_date,
                    book_quantity_kg: Number(auditForm.book_quantity_kg),
                    physical_quantity_kg: Number(auditForm.physical_quantity_kg),
                    findings: auditForm.findings || undefined,
                  });
                  addToast('Warehouse audit recorded', 'success');
                  setAuditForm((p) => ({ ...p, book_quantity_kg: '', physical_quantity_kg: '', findings: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Audit recording failed', 'error');
                }
              }}
              className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <select
                required
                value={auditForm.warehouse_id}
                onChange={(e) => setAuditForm((p) => ({ ...p, warehouse_id: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              >
                <option value="">Warehouse *</option>
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={auditForm.audit_date}
                onChange={(e) => setAuditForm((p) => ({ ...p, audit_date: e.target.value }))}
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <input
                type="number"
                required
                value={auditForm.book_quantity_kg}
                onChange={(e) => setAuditForm((p) => ({ ...p, book_quantity_kg: e.target.value }))}
                placeholder="Book Qty kg *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <input
                type="number"
                required
                value={auditForm.physical_quantity_kg}
                onChange={(e) => setAuditForm((p) => ({ ...p, physical_quantity_kg: e.target.value }))}
                placeholder="Physical Qty kg *"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <input
                value={auditForm.findings}
                onChange={(e) => setAuditForm((p) => ({ ...p, findings: e.target.value }))}
                placeholder="Findings"
                className="px-2 py-2 border rounded-lg text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
              >
                + Record Audit
              </button>
            </form>

            <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
              <ul className="divide-y text-sm">
                {audits.map((a: any) => (
                  <li key={a.id} className="py-2 flex justify-between">
                    <span>
                      <strong className="font-mono text-xs text-emerald-800 mr-2">{a.audit_code}</strong>
                      {String(a.audit_date).slice(0, 10)} · Book: {a.book_quantity_kg} kg · Phys:{' '}
                      {a.physical_quantity_kg} kg
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        a.status === 'VARIANCE_FLAGGED' ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      Var: {a.variance_kg} kg ({a.status})
                    </span>
                  </li>
                ))}
                {audits.length === 0 && (
                  <li className="py-4 text-stone-500 text-xs">No warehouse audits recorded yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map((t) => (
          <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    </MainLayout>
  );
}
