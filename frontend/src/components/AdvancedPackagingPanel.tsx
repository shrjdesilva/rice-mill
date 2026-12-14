import { useCallback, useEffect, useState } from 'react';
import {
  AdvancedPackagingAPI,
  DashboardAPI,
  type FinishedGoodsLot,
} from '../services/endpoints';

interface Props {
  finishedGoodsLots: FinishedGoodsLot[];
  onNotify: (message: string, type: 'success' | 'error' | 'info') => void;
  onRefreshLots: () => Promise<void> | void;
}

export function AdvancedPackagingPanel({
  finishedGoodsLots,
  onNotify,
  onRefreshLots,
}: Props) {
  const [subTab, setSubTab] = useState<'orders' | 'sizes' | 'materials' | 'repacking' | 'reports'>(
    'orders',
  );

  const [mills, setMills] = useState<Array<{ id: string; name: string }>>([]);
  const [bagSizes, setBagSizes] = useState<any[]>([]);
  const [bagDesigns, setBagDesigns] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [repacks, setRepacks] = useState<any[]>([]);
  const [reports, setReports] = useState<any>(null);

  const defaultMill = localStorage.getItem('selected_mill_id') || '';

  const [sizeForm, setSizeForm] = useState({
    code: '',
    label: '',
    weight_kg: '',
    underweight_tolerance_g: '0',
    overweight_tolerance_g: '50',
  });

  const [designForm, setDesignForm] = useState({
    brand_name: '',
    rice_product_name: '',
    bag_size_id: '',
    bag_material: 'PP_WOVEN',
    design_name: '',
    printing_version: 'v1.0',
    supplier_name: '',
    purchase_price_lkr: '',
    barcode_format: 'EAN13',
  });

  const [matForm, setMatForm] = useState({
    mill_id: defaultMill,
    name: '',
    category: 'EMPTY_BAG',
    bag_size_id: '',
    unit_of_measure: 'PCS',
    unit_cost_lkr: '',
    opening_stock_qty: '',
    reorder_level_qty: '100',
  });

  const [orderForm, setOrderForm] = useState({
    mill_id: defaultMill,
    source_finished_goods_lot_id: '',
    source_paddy_batch_ref: '',
    rice_product_name: '',
    brand_name: '',
    bag_size_id: '',
    bag_design_id: '',
    packaging_material_id: '',
    rice_input_kg: '1000',
    packing_line: 'LINE-1',
    operator_name: '',
  });

  const [repackForm, setRepackForm] = useState({
    mill_id: defaultMill,
    source_packed_lot_id: '',
    action_type: 'BAG_REPLACEMENT',
    damaged_bags_count: '1',
    repacked_bags_count: '1',
    replacement_material_id: '',
    repacking_cost_lkr: '0',
    reason: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [mRes, bsRes, bdRes, matRes, pkoRes, rpkRes, repRes] = await Promise.all([
        DashboardAPI.getOperationsOverview().catch(() => ({ data: { mills: [] } })),
        AdvancedPackagingAPI.listBagSizes().catch(() => ({ data: [] })),
        AdvancedPackagingAPI.listBagDesigns().catch(() => ({ data: [] })),
        AdvancedPackagingAPI.listMaterials().catch(() => ({ data: [] })),
        AdvancedPackagingAPI.listPackingOrders().catch(() => ({ data: [] })),
        AdvancedPackagingAPI.listRepackingOrders().catch(() => ({ data: [] })),
        AdvancedPackagingAPI.getReports().catch(() => ({ data: null })),
      ]);
      setMills(mRes.data?.mills ?? []);
      setBagSizes(Array.isArray(bsRes.data) ? bsRes.data : []);
      setBagDesigns(Array.isArray(bdRes.data) ? bdRes.data : []);
      setMaterials(Array.isArray(matRes.data) ? matRes.data : []);
      setOrders(Array.isArray(pkoRes.data) ? pkoRes.data : []);
      setRepacks(Array.isArray(rpkRes.data) ? rpkRes.data : []);
      setReports(repRes.data ?? null);
    } catch (err: any) {
      onNotify(err.response?.data?.message || 'Failed to load M24 packaging data', 'error');
    }
  }, [onNotify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const selectedSizeObj = bagSizes.find((s) => s.id === orderForm.bag_size_id);
  const autoExpectedBags =
    selectedSizeObj && Number(orderForm.rice_input_kg) > 0
      ? Math.floor(Number(orderForm.rice_input_kg) / Number(selectedSizeObj.weight_kg))
      : 0;
  const autoRemainingLoose =
    selectedSizeObj && Number(orderForm.rice_input_kg) > 0
      ? Number(
          (
            Number(orderForm.rice_input_kg) -
            autoExpectedBags * Number(selectedSizeObj.weight_kg)
          ).toFixed(2),
        )
      : 0;

  const releasedLooseLots = finishedGoodsLots.filter(
    (l) => l.status === 'RELEASED' && Number(l.current_quantity_kg) > 0,
  );
  const packedLots = finishedGoodsLots.filter((l) => l.package_count && l.package_count > 0);

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-stone-200 p-3 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['orders', `Packing Orders & QC (${orders.length})`],
              ['sizes', `Bag Sizes (${bagSizes.length}) & Designs (${bagDesigns.length})`],
              ['materials', `Material Inventory (${materials.length})`],
              ['repacking', `Repacking & Damaged (${repacks.length})`],
              ['reports', 'Packaging Reports'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSubTab(k)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                subTab === k
                  ? 'bg-emerald-800 text-amber-50 shadow-xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {bagSizes.length === 0 && (
          <button
            type="button"
            onClick={async () => {
              try {
                await AdvancedPackagingAPI.seedDefaultBagSizes();
                onNotify('Seeded initial 5 kg & 25 kg bag sizes', 'success');
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Failed to seed bag sizes', 'error');
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
          >
            + Seed 5 kg & 25 kg Sizes
          </button>
        )}
      </div>

      {/* TAB 1: Packing Orders & Weight QC */}
      {subTab === 'orders' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
            <strong>Weight Verification Notice:</strong> Weight checks performed here are internal
            QC controls only and do not certify legal net-weight compliance under Sri Lankan
            Measurement Units, Standards and Services Department regulations. Finished stock is
            created <strong>only after supervisor approval (SoD enforced)</strong>.
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await AdvancedPackagingAPI.createPackingOrder({
                  ...orderForm,
                  rice_input_kg: Number(orderForm.rice_input_kg),
                  bag_design_id: orderForm.bag_design_id || undefined,
                  packaging_material_id: orderForm.packaging_material_id || undefined,
                  source_paddy_batch_ref: orderForm.source_paddy_batch_ref || undefined,
                  brand_name: orderForm.brand_name || undefined,
                });
                onNotify('Packing production order created (IN_PROGRESS)', 'success');
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Failed to create packing order', 'error');
              }
            }}
            className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-stone-900 text-sm">
                Create Packing Production Order (Auto-Calculator)
              </h3>
              {selectedSizeObj && (
                <div className="text-xs font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200 px-3 py-1 rounded-full">
                  Auto Calc: {orderForm.rice_input_kg || 0} kg ÷ {selectedSizeObj.weight_kg} kg ={' '}
                  <strong>{autoExpectedBags} bags</strong> (est. {autoRemainingLoose} kg loose)
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <select
                required
                value={orderForm.mill_id}
                onChange={(e) => setOrderForm((p) => ({ ...p, mill_id: e.target.value }))}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Select Mill *</option>
                {mills.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                required
                value={orderForm.source_finished_goods_lot_id}
                onChange={(e) =>
                  setOrderForm((p) => ({ ...p, source_finished_goods_lot_id: e.target.value }))
                }
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Source Loose Rice Lot (RELEASED) *</option>
                {releasedLooseLots.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lot_number} ({l.current_quantity_kg} kg · {l.ownership_type})
                  </option>
                ))}
              </select>
              <select
                required
                value={orderForm.bag_size_id}
                onChange={(e) => setOrderForm((p) => ({ ...p, bag_size_id: e.target.value }))}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Configurable Bag Size *</option>
                {bagSizes.map((bs) => (
                  <option key={bs.id} value={bs.id}>
                    {bs.label} ({bs.weight_kg} kg)
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                required
                value={orderForm.rice_input_kg}
                onChange={(e) => setOrderForm((p) => ({ ...p, rice_input_kg: e.target.value }))}
                placeholder="Rice Input (kg) *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="text"
                required
                value={orderForm.rice_product_name}
                onChange={(e) => setOrderForm((p) => ({ ...p, rice_product_name: e.target.value }))}
                placeholder="Rice Product Name *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <select
                value={orderForm.packaging_material_id}
                onChange={(e) =>
                  setOrderForm((p) => ({ ...p, packaging_material_id: e.target.value }))
                }
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Packaging Material (Optional)</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.material_code} — {m.name} (Stock: {m.current_stock_qty})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={orderForm.operator_name}
                onChange={(e) => setOrderForm((p) => ({ ...p, operator_name: e.target.value }))}
                placeholder="Packing Operator *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold"
              >
                + Start Packing Order
              </button>
            </div>
          </form>

          <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-stone-50 text-xs uppercase text-stone-600">
                <tr>
                  <th className="px-3 py-2">Order / Trace</th>
                  <th className="px-3 py-2">Product & Ownership</th>
                  <th className="px-3 py-2">Bag Size</th>
                  <th className="px-3 py-2 text-right">Expected / Actual</th>
                  <th className="px-3 py-2 text-right">Damaged / Var (kg)</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50">
                    <td className="px-3 py-2">
                      <div className="font-mono text-xs font-bold text-emerald-800">
                        {o.order_number}
                      </div>
                      <div className="font-mono text-[11px] text-stone-500">{o.batch_trace_code}</div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-stone-900">{o.rice_product_name}</div>
                      <div className="text-xs text-stone-500">
                        {o.ownership_type} · {o.packing_line} · {o.operator_name}
                      </div>
                    </td>
                    <td className="px-3 py-2 font-semibold">{o.bag_size_kg} kg</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {o.expected_bags} exp / <strong>{o.actual_completed_bags}</strong> done
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {o.damaged_bags} dmg /{' '}
                      <span className={o.variance_flagged ? 'text-red-600 font-bold' : ''}>
                        {o.packing_variance_kg} kg
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-800">
                        {o.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 space-x-1.5 whitespace-nowrap">
                      {o.status === 'IN_PROGRESS' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const bags = window.prompt('Actual Completed Bags:', String(o.expected_bags));
                            if (bags === null) return;
                            const damaged = window.prompt('Damaged Bags Count:', '0');
                            if (damaged === null) return;
                            try {
                              await AdvancedPackagingAPI.recordPackingOutput(o.id, {
                                actual_completed_bags: Number(bags),
                                damaged_bags: Number(damaged),
                              });
                              onNotify(`${o.order_number} output recorded (pending supervisor approval)`, 'success');
                              await loadAll();
                            } catch (err: any) {
                              onNotify(err.response?.data?.message || 'Failed to record output', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-amber-600 text-white rounded"
                        >
                          Complete Output
                        </button>
                      )}
                      {(o.status === 'IN_PROGRESS' || o.status === 'PENDING_APPROVAL') && (
                        <button
                          type="button"
                          onClick={async () => {
                            const actualW = window.prompt(
                              `Sample Weight Check (Target ${o.bag_size_kg} kg):`,
                              String(o.bag_size_kg),
                            );
                            if (!actualW) return;
                            try {
                              const res = await AdvancedPackagingAPI.recordWeightCheck(o.id, {
                                sample_number: 1,
                                actual_weight_kg: Number(actualW),
                              });
                              onNotify(`Weight QC: ${res.data?.check?.status}`, 'info');
                            } catch (err: any) {
                              onNotify(err.response?.data?.message || 'Weight check failed', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-stone-700 text-white rounded"
                        >
                          Weight QC
                        </button>
                      )}
                      {o.status === 'PENDING_APPROVAL' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await AdvancedPackagingAPI.approvePackingOrder(o.id, {
                                acknowledge_variance: Boolean(o.variance_flagged),
                              });
                              onNotify(`${o.order_number} approved & finished stock created`, 'success');
                              await loadAll();
                              await onRefreshLots();
                            } catch (err: any) {
                              onNotify(err.response?.data?.message || 'Approval blocked', 'error');
                            }
                          }}
                          className="px-2 py-1 text-xs bg-emerald-700 text-white rounded"
                        >
                          Supervisor Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-6 text-center text-stone-500">
                      No packing production orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Configurable Bag Sizes & Designs */}
      {subTab === 'sizes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-stone-900 text-sm">
              Configurable Bag Sizes (Add 1 kg, 2 kg, 10 kg, 50 kg, etc.)
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await AdvancedPackagingAPI.createBagSize({
                    ...sizeForm,
                    weight_kg: Number(sizeForm.weight_kg),
                    underweight_tolerance_g: Number(sizeForm.underweight_tolerance_g),
                    overweight_tolerance_g: Number(sizeForm.overweight_tolerance_g),
                  });
                  onNotify(`Bag size ${sizeForm.label} added`, 'success');
                  setSizeForm({
                    code: '',
                    label: '',
                    weight_kg: '',
                    underweight_tolerance_g: '0',
                    overweight_tolerance_g: '50',
                  });
                  await loadAll();
                } catch (err: any) {
                  onNotify(err.response?.data?.message || 'Failed to add bag size', 'error');
                }
              }}
              className="grid grid-cols-2 gap-2"
            >
              <input
                required
                value={sizeForm.code}
                onChange={(e) => setSizeForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="Code (e.g. BAG-10KG)"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                required
                value={sizeForm.label}
                onChange={(e) => setSizeForm((p) => ({ ...p, label: e.target.value }))}
                placeholder="Label (e.g. 10 kg Bag)"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="number"
                step="0.1"
                required
                value={sizeForm.weight_kg}
                onChange={(e) => setSizeForm((p) => ({ ...p, weight_kg: e.target.value }))}
                placeholder="Weight kg *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
              >
                + Add Bag Size
              </button>
            </form>
            <ul className="divide-y text-sm">
              {bagSizes.map((s) => (
                <li key={s.id} className="py-2 flex justify-between">
                  <span>
                    <strong className="font-mono text-xs text-emerald-800 mr-2">{s.code}</strong>
                    {s.label}
                  </span>
                  <span className="font-semibold text-stone-700">{s.weight_kg} kg</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-stone-900 text-sm">Bag Designs & Printing Versions</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await AdvancedPackagingAPI.createBagDesign({
                    ...designForm,
                    purchase_price_lkr: Number(designForm.purchase_price_lkr || 0),
                  });
                  onNotify('Bag design registered', 'success');
                  setDesignForm((p) => ({ ...p, design_name: '', rice_product_name: '' }));
                  await loadAll();
                } catch (err: any) {
                  onNotify(err.response?.data?.message || 'Failed to register bag design', 'error');
                }
              }}
              className="grid grid-cols-2 gap-2"
            >
              <input
                required
                value={designForm.brand_name}
                onChange={(e) => setDesignForm((p) => ({ ...p, brand_name: e.target.value }))}
                placeholder="Brand Name *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                required
                value={designForm.rice_product_name}
                onChange={(e) => setDesignForm((p) => ({ ...p, rice_product_name: e.target.value }))}
                placeholder="Rice Product *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <select
                required
                value={designForm.bag_size_id}
                onChange={(e) => setDesignForm((p) => ({ ...p, bag_size_id: e.target.value }))}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Bag Size *</option>
                {bagSizes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select
                value={designForm.bag_material}
                onChange={(e) => setDesignForm((p) => ({ ...p, bag_material: e.target.value }))}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="PP_WOVEN">PP Woven</option>
                <option value="LAMINATED_BOPP">Laminated BOPP</option>
                <option value="KRAFT_PAPER">Kraft Paper</option>
                <option value="JUTE">Jute</option>
                <option value="LDPE">LDPE</option>
              </select>
              <input
                required
                value={designForm.design_name}
                onChange={(e) => setDesignForm((p) => ({ ...p, design_name: e.target.value }))}
                placeholder="Design Name *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="number"
                step="0.01"
                required
                value={designForm.purchase_price_lkr}
                onChange={(e) => setDesignForm((p) => ({ ...p, purchase_price_lkr: e.target.value }))}
                placeholder="Price LKR *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="col-span-2 px-3 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
              >
                + Register Bag Design
              </button>
            </form>
            <ul className="divide-y text-sm">
              {bagDesigns.map((d) => (
                <li key={d.id} className="py-2 flex justify-between">
                  <span>
                    <strong className="font-mono text-xs text-emerald-800 mr-2">{d.design_code}</strong>
                    {d.brand_name} · {d.design_name} ({d.printing_version})
                  </span>
                  <span className="text-stone-600">
                    {d.bag_material} · LKR {d.purchase_price_lkr}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: Packaging Material Inventory */}
      {subTab === 'materials' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await AdvancedPackagingAPI.createMaterial({
                  ...matForm,
                  bag_size_id: matForm.bag_size_id || undefined,
                  unit_cost_lkr: Number(matForm.unit_cost_lkr || 0),
                  opening_stock_qty: Number(matForm.opening_stock_qty || 0),
                  reorder_level_qty: Number(matForm.reorder_level_qty || 100),
                });
                onNotify('Packaging material registered', 'success');
                setMatForm((p) => ({ ...p, name: '', opening_stock_qty: '' }));
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Failed to register material', 'error');
              }
            }}
            className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-2"
          >
            <select
              required
              value={matForm.mill_id}
              onChange={(e) => setMatForm((p) => ({ ...p, mill_id: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="">Select Mill *</option>
              {mills.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              required
              value={matForm.name}
              onChange={(e) => setMatForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Material Name *"
              className="px-3 py-2 border rounded-lg text-sm"
            />
            <select
              value={matForm.category}
              onChange={(e) => setMatForm((p) => ({ ...p, category: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="EMPTY_BAG">Empty Bags</option>
              <option value="PRINTED_PACKAGING">Printed Packaging</option>
              <option value="LABEL">Labels</option>
              <option value="STITCHING_THREAD">Stitching Thread</option>
              <option value="CONSUMABLE">Consumable</option>
            </select>
            <input
              type="number"
              step="0.01"
              required
              value={matForm.unit_cost_lkr}
              onChange={(e) => setMatForm((p) => ({ ...p, unit_cost_lkr: e.target.value }))}
              placeholder="Unit Cost LKR *"
              className="px-3 py-2 border rounded-lg text-sm"
            />
            <input
              type="number"
              value={matForm.opening_stock_qty}
              onChange={(e) => setMatForm((p) => ({ ...p, opening_stock_qty: e.target.value }))}
              placeholder="Opening Qty"
              className="px-3 py-2 border rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
            >
              + Add Material
            </button>
          </form>

          <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-stone-50 text-xs uppercase text-stone-600">
                <tr>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Material</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2 text-right">Stock Balance</th>
                  <th className="px-3 py-2 text-right">Unit Cost</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {materials.map((m) => (
                  <tr key={m.id}>
                    <td className="px-3 py-2 font-mono text-xs font-bold text-emerald-800">
                      {m.material_code}
                    </td>
                    <td className="px-3 py-2 font-medium">{m.name}</td>
                    <td className="px-3 py-2 text-xs">{m.category}</td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums">
                      {m.current_stock_qty} {m.unit_of_measure}
                    </td>
                    <td className="px-3 py-2 text-right">LKR {m.unit_cost_lkr}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const qty = window.prompt(`Receive stock quantity for ${m.name}:`, '500');
                          if (!qty) return;
                          try {
                            await AdvancedPackagingAPI.recordMaterialMovement(m.id, {
                              movement_type: 'RECEIPT',
                              quantity: Number(qty),
                              notes: 'Stock receipt',
                            });
                            onNotify('Stock receipt recorded', 'success');
                            await loadAll();
                          } catch (err: any) {
                            onNotify(err.response?.data?.message || 'Movement failed', 'error');
                          }
                        }}
                        className="px-2 py-1 text-xs bg-emerald-700 text-white rounded"
                      >
                        + Receive
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Repacking & Damaged Bags */}
      {subTab === 'repacking' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await AdvancedPackagingAPI.createRepackingOrder({
                  ...repackForm,
                  damaged_bags_count: Number(repackForm.damaged_bags_count),
                  repacked_bags_count: Number(repackForm.repacked_bags_count),
                  repacking_cost_lkr: Number(repackForm.repacking_cost_lkr || 0),
                  replacement_material_id: repackForm.replacement_material_id || undefined,
                });
                onNotify('Repacking order recorded with preserved batch traceability', 'success');
                setRepackForm((p) => ({ ...p, reason: '' }));
                await loadAll();
              } catch (err: any) {
                onNotify(err.response?.data?.message || 'Repacking failed', 'error');
              }
            }}
            className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-2"
          >
            <select
              required
              value={repackForm.mill_id}
              onChange={(e) => setRepackForm((p) => ({ ...p, mill_id: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="">Mill *</option>
              {mills.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select
              required
              value={repackForm.source_packed_lot_id}
              onChange={(e) => setRepackForm((p) => ({ ...p, source_packed_lot_id: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="">Packed Lot *</option>
              {packedLots.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lot_number} ({l.package_count} x {l.package_size_kg} kg)
                </option>
              ))}
            </select>
            <select
              value={repackForm.action_type}
              onChange={(e) => setRepackForm((p) => ({ ...p, action_type: e.target.value }))}
              className="px-3 py-2 border rounded-lg text-sm"
            >
              <option value="BAG_REPLACEMENT">Bag Replacement</option>
              <option value="REPACK">Full Repack</option>
              <option value="DAMAGED_WRITE_OFF">Damaged Write-Off</option>
            </select>
            <input
              type="number"
              required
              value={repackForm.damaged_bags_count}
              onChange={(e) => setRepackForm((p) => ({ ...p, damaged_bags_count: e.target.value }))}
              placeholder="Damaged Bags *"
              className="px-3 py-2 border rounded-lg text-sm"
            />
            <input
              type="text"
              required
              value={repackForm.reason}
              onChange={(e) => setRepackForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Reason *"
              className="px-3 py-2 border rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold"
            >
              + Record Repack
            </button>
          </form>

          <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
            <ul className="divide-y text-sm">
              {repacks.map((r) => (
                <li key={r.id} className="py-2 flex justify-between">
                  <span>
                    <strong className="font-mono text-xs text-emerald-800 mr-2">
                      {r.repack_number}
                    </strong>
                    {r.action_type} · Trace: <code>{r.original_batch_trace_code}</code> · {r.reason}
                  </span>
                  <span className="font-semibold text-stone-700">
                    {r.damaged_bags_count} dmg / LKR {r.repacking_cost_lkr}
                  </span>
                </li>
              ))}
              {repacks.length === 0 && (
                <li className="py-4 text-stone-500">No repacking or damaged bag events recorded.</li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 5: Packaging Reports */}
      {subTab === 'reports' && reports && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['Total Bags Produced', reports.summary.total_bags_produced],
              ['Total Packed Weight', `${reports.summary.total_packed_kg} kg`],
              ['Avg Packaging Cost/kg', `LKR ${reports.summary.avg_cost_per_kg_lkr}`],
              ['Damaged Bags / Variance', `${reports.summary.total_damaged_bags} / ${reports.summary.total_variance_kg} kg`],
            ].map(([label, val]) => (
              <div key={String(label)} className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
                <div className="text-xs font-semibold uppercase text-stone-500">{label}</div>
                <div className="text-xl font-extrabold text-stone-900 mt-1 tabular-nums">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
              <h4 className="font-bold text-sm text-stone-900 mb-2">Production by Bag Size (5 kg, 25 kg, Custom)</h4>
              <ul className="divide-y text-sm">
                {Object.entries(reports.by_bag_size || {}).map(([size, stats]: [string, any]) => (
                  <li key={size} className="py-1.5 flex justify-between">
                    <span className="font-medium">{size}</span>
                    <span>
                      {stats.bags} bags · {stats.weight_kg} kg ({stats.orders} orders)
                    </span>
                  </li>
                ))}
                {Object.keys(reports.by_bag_size || {}).length === 0 && (
                  <li className="py-3 text-stone-400 text-xs">No approved packing orders yet.</li>
                )}
              </ul>
            </div>

            <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
              <h4 className="font-bold text-sm text-stone-900 mb-2">Line & Operator Performance</h4>
              <ul className="divide-y text-sm">
                {Object.entries(reports.by_operator || {}).map(([op, stats]: [string, any]) => (
                  <li key={op} className="py-1.5 flex justify-between">
                    <span className="font-medium">{op}</span>
                    <span>
                      {stats.bags} bags · {stats.damaged_bags} damaged ({stats.orders} runs)
                    </span>
                  </li>
                ))}
                {Object.keys(reports.by_operator || {}).length === 0 && (
                  <li className="py-3 text-stone-400 text-xs">No operator data yet.</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
