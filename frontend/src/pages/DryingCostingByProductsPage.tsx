import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { Toast, useToast } from '../components/Toast';
import {
  DashboardAPI,
  DryingCostingByProductsAPI,
  InventoryProductionAPI,
} from '../services/endpoints';

export default function DryingCostingByProductsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [tab, setTab] = useUrlTab(['drying', 'costing', 'byproducts'] as const, 'drying');

  const [mills, setMills] = useState<Array<{ id: string; name: string }>>([]);
  const [paddyLots, setPaddyLots] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [dryingBatches, setDryingBatches] = useState<any[]>([]);
  const [batchCosts, setBatchCosts] = useState<any[]>([]);
  const [byProducts, setByProducts] = useState<any[]>([]);

  const defaultMill = localStorage.getItem('selected_mill_id') || '';

  const [dryingForm, setDryingForm] = useState({
    mill_id: defaultMill,
    paddy_lot_id: '',
    dryer_name: 'Dryer Unit 01',
    input_quantity_kg: '',
    initial_moisture_percent: '19',
    target_moisture_percent: '14',
    fuel_cost_lkr: '0',
    electricity_cost_lkr: '0',
    labour_cost_lkr: '0',
  });

  const [costForm, setCostForm] = useState({
    production_batch_id: '',
    paddy_cost_lkr: '',
    transport_cost_lkr: '0',
    drying_cost_lkr: '0',
    labour_cost_lkr: '0',
    electricity_fuel_cost_lkr: '0',
    machine_overhead_lkr: '0',
    packaging_cost_lkr: '0',
    byproduct_credit_lkr: '0',
    output_rice_kg: '',
  });

  const [byProductForm, setByProductForm] = useState({
    mill_id: defaultMill,
    byproduct_type: 'BRAN',
    ownership_type: 'COMPANY_OWNED_BYPRODUCT',
    owner_name: '',
    settlement_policy: 'COMPANY_RETAINED',
    quantity_kg: '',
    unit_valuation_lkr: '',
    warehouse_name: 'By-Product Store',
  });

  const loadAll = useCallback(async () => {
    try {
      const [millsRes, lotsRes, batchesRes, dryingRes, costsRes, bypRes] = await Promise.all([
        DashboardAPI.getOperationsOverview().catch(() => ({ data: { mills: [] } })),
        InventoryProductionAPI.listPaddyLots({ page: 1, limit: 100 }).catch(() => ({
          data: { data: [] },
        })),
        InventoryProductionAPI.listProductionBatches({ page: 1, limit: 100 }).catch(() => ({
          data: { data: [] },
        })),
        DryingCostingByProductsAPI.listDryingBatches().catch(() => ({ data: [] })),
        DryingCostingByProductsAPI.listBatchCosts().catch(() => ({ data: [] })),
        DryingCostingByProductsAPI.listByProducts().catch(() => ({ data: [] })),
      ]);

      setMills(millsRes.data?.mills ?? []);
      setPaddyLots(lotsRes.data?.data ?? []);
      setBatches(batchesRes.data?.data ?? []);
      setDryingBatches(Array.isArray(dryingRes.data) ? dryingRes.data : []);
      setBatchCosts(Array.isArray(costsRes.data) ? costsRes.data : []);
      setByProducts(Array.isArray(bypRes.data) ? bypRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleStartDrying = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await DryingCostingByProductsAPI.createDryingBatch({
        ...dryingForm,
        input_quantity_kg: Number(dryingForm.input_quantity_kg),
        initial_moisture_percent: Number(dryingForm.initial_moisture_percent),
        target_moisture_percent: Number(dryingForm.target_moisture_percent),
        fuel_cost_lkr: Number(dryingForm.fuel_cost_lkr || 0),
        electricity_cost_lkr: Number(dryingForm.electricity_cost_lkr || 0),
        labour_cost_lkr: Number(dryingForm.labour_cost_lkr || 0),
      });
      addToast(`Drying batch ${res.data?.drying_number} started`, 'success');
      setDryingForm((p) => ({ ...p, input_quantity_kg: '' }));
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to start drying batch', 'error');
    }
  };

  const handleCompleteDrying = async (batch: any) => {
    const outStr = window.prompt(
      `Enter final dried output weight (kg, max ${batch.input_quantity_kg}):`,
      String(batch.input_quantity_kg),
    );
    if (!outStr || Number.isNaN(Number(outStr))) return;
    const moistStr = window.prompt('Enter final moisture %:', String(batch.target_moisture_percent));
    if (!moistStr || Number.isNaN(Number(moistStr))) return;
    try {
      await DryingCostingByProductsAPI.completeDryingBatch(batch.id, {
        output_quantity_kg: Number(outStr),
        final_moisture_percent: Number(moistStr),
      });
      addToast('Drying batch completed & moisture loss posted to stock ledger', 'success');
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to complete drying batch', 'error');
    }
  };

  const handleSaveBatchCost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await DryingCostingByProductsAPI.upsertBatchCost({
        production_batch_id: costForm.production_batch_id,
        paddy_cost_lkr: Number(costForm.paddy_cost_lkr),
        transport_cost_lkr: Number(costForm.transport_cost_lkr || 0),
        drying_cost_lkr: Number(costForm.drying_cost_lkr || 0),
        labour_cost_lkr: Number(costForm.labour_cost_lkr || 0),
        electricity_fuel_cost_lkr: Number(costForm.electricity_fuel_cost_lkr || 0),
        machine_overhead_lkr: Number(costForm.machine_overhead_lkr || 0),
        packaging_cost_lkr: Number(costForm.packaging_cost_lkr || 0),
        byproduct_credit_lkr: Number(costForm.byproduct_credit_lkr || 0),
        output_rice_kg: costForm.output_rice_kg ? Number(costForm.output_rice_kg) : undefined,
      });
      addToast(`Batch cost saved: LKR ${res.data?.cost_per_kg_lkr}/kg`, 'success');
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to calculate batch cost', 'error');
    }
  };

  const handleCreateByProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await DryingCostingByProductsAPI.createByProduct({
        ...byProductForm,
        quantity_kg: Number(byProductForm.quantity_kg),
        unit_valuation_lkr: byProductForm.unit_valuation_lkr
          ? Number(byProductForm.unit_valuation_lkr)
          : undefined,
        owner_name: byProductForm.owner_name || undefined,
      });
      addToast(`By-product lot ${res.data?.byproduct_code} created`, 'success');
      setByProductForm((p) => ({ ...p, quantity_kg: '' }));
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to record by-product', 'error');
    }
  };

  const handleDispatchByProduct = async (lot: any) => {
    const qtyStr = window.prompt(
      `Quantity to dispatch (max ${lot.current_quantity_kg} kg):`,
      String(lot.current_quantity_kg),
    );
    if (!qtyStr || Number.isNaN(Number(qtyStr))) return;
    const disposition =
      lot.ownership_type === 'CUSTOMER_OWNED_BYPRODUCT' ? 'SETTLED_TO_CUSTOMER' : 'SOLD';
    try {
      await DryingCostingByProductsAPI.dispatchByProduct(lot.id, {
        quantity_kg: Number(qtyStr),
        disposition,
      });
      addToast(`By-product dispatched (${disposition})`, 'success');
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Dispatch failed', 'error');
    }
  };

  return (
    <MainLayout title="Drying, Costing & By-Products">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Drying, Production Costing & By-Products (M19, M20, M23)
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Moisture-tracked drying batches, batch cost per kg computation, and ownership-segregated by-product inventory
            </p>
          </div>
          <div className="flex gap-2">
            {(
              [
                ['drying', `Drying (${dryingBatches.length})`],
                ['costing', `Batch Costing (${batchCosts.length})`],
                ['byproducts', `By-Products (${byProducts.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  tab === k
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'drying' && (
          <div className="space-y-4">
            <form
              onSubmit={handleStartDrying}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-4 gap-2"
            >
              <select
                required
                value={dryingForm.mill_id}
                onChange={(e) => setDryingForm((p) => ({ ...p, mill_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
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
                value={dryingForm.paddy_lot_id}
                onChange={(e) => setDryingForm((p) => ({ ...p, paddy_lot_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Paddy Lot *</option>
                {paddyLots.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lot_number} ({l.current_quantity_kg} kg)
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={dryingForm.dryer_name}
                onChange={(e) => setDryingForm((p) => ({ ...p, dryer_name: e.target.value }))}
                placeholder="Dryer Name"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                required
                value={dryingForm.input_quantity_kg}
                onChange={(e) => setDryingForm((p) => ({ ...p, input_quantity_kg: e.target.value }))}
                placeholder="Input kg *"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.1"
                required
                value={dryingForm.initial_moisture_percent}
                onChange={(e) =>
                  setDryingForm((p) => ({ ...p, initial_moisture_percent: e.target.value }))
                }
                placeholder="Initial Moisture %"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.1"
                value={dryingForm.target_moisture_percent}
                onChange={(e) =>
                  setDryingForm((p) => ({ ...p, target_moisture_percent: e.target.value }))
                }
                placeholder="Target Moisture %"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={dryingForm.fuel_cost_lkr}
                onChange={(e) => setDryingForm((p) => ({ ...p, fuel_cost_lkr: e.target.value }))}
                placeholder="Fuel Cost LKR"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
              >
                + Start Drying Batch
              </button>
            </form>

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Drying #</th>
                    <th className="px-4 py-3 text-left font-semibold">Dryer</th>
                    <th className="px-4 py-3 text-right font-semibold">Input / Output kg</th>
                    <th className="px-4 py-3 text-right font-semibold">Moisture %</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Cost (LKR)</th>
                    <th className="px-4 py-3 text-left font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {dryingBatches.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                        {d.drying_number}
                      </td>
                      <td className="px-4 py-3">{d.dryer_name}</td>
                      <td className="px-4 py-3 text-right">
                        {d.input_quantity_kg} / {d.output_quantity_kg ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {d.initial_moisture_percent}% → {d.final_moisture_percent ?? d.target_moisture_percent}%
                      </td>
                      <td className="px-4 py-3 text-right">
                        LKR {Number(d.total_drying_cost_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">{d.status}</td>
                      <td className="px-4 py-3 text-right">
                        {d.status === 'IN_PROGRESS' && (
                          <button
                            onClick={() => void handleCompleteDrying(d)}
                            className="text-emerald-600 hover:underline text-xs font-medium"
                          >
                            Complete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {dryingBatches.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                        No drying batches recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'costing' && (
          <div className="space-y-4">
            <form
              onSubmit={handleSaveBatchCost}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-4 gap-2"
            >
              <select
                required
                value={costForm.production_batch_id}
                onChange={(e) =>
                  setCostForm((p) => ({ ...p, production_batch_id: e.target.value }))
                }
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Production Batch *</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batch_number} ({b.paddy_variety})
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                required
                value={costForm.paddy_cost_lkr}
                onChange={(e) => setCostForm((p) => ({ ...p, paddy_cost_lkr: e.target.value }))}
                placeholder="Paddy Cost LKR *"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={costForm.drying_cost_lkr}
                onChange={(e) => setCostForm((p) => ({ ...p, drying_cost_lkr: e.target.value }))}
                placeholder="Drying Cost LKR"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={costForm.labour_cost_lkr}
                onChange={(e) => setCostForm((p) => ({ ...p, labour_cost_lkr: e.target.value }))}
                placeholder="Labour Cost LKR"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={costForm.electricity_fuel_cost_lkr}
                onChange={(e) =>
                  setCostForm((p) => ({ ...p, electricity_fuel_cost_lkr: e.target.value }))
                }
                placeholder="Electricity/Fuel LKR"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={costForm.byproduct_credit_lkr}
                onChange={(e) =>
                  setCostForm((p) => ({ ...p, byproduct_credit_lkr: e.target.value }))
                }
                placeholder="By-Product Credit LKR"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={costForm.output_rice_kg}
                onChange={(e) => setCostForm((p) => ({ ...p, output_rice_kg: e.target.value }))}
                placeholder="Output Rice kg (auto if blank)"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
              >
                Compute Cost / KG
              </button>
            </form>

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Batch ID</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Cost</th>
                    <th className="px-4 py-3 text-right font-semibold">By-Product Credit</th>
                    <th className="px-4 py-3 text-right font-semibold">Net Rice Cost</th>
                    <th className="px-4 py-3 text-right font-semibold">Output Rice kg</th>
                    <th className="px-4 py-3 text-right font-semibold">Cost / kg (LKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {batchCosts.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-mono text-xs">
                        {c.production_batch_id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        LKR {Number(c.total_production_cost_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-700">
                        LKR {Number(c.byproduct_credit_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        LKR {Number(c.net_rice_cost_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">{c.output_rice_kg} kg</td>
                      <td className="px-4 py-3 text-right font-bold text-indigo-700">
                        LKR {Number(c.cost_per_kg_lkr).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {batchCosts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                        No batch costings calculated yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'byproducts' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateByProduct}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-5 gap-2"
            >
              <select
                required
                value={byProductForm.mill_id}
                onChange={(e) => setByProductForm((p) => ({ ...p, mill_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Mill *</option>
                {mills.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                value={byProductForm.byproduct_type}
                onChange={(e) =>
                  setByProductForm((p) => ({ ...p, byproduct_type: e.target.value }))
                }
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="BRAN">Bran</option>
                <option value="HUSK">Husk</option>
                <option value="BROKEN_RICE">Broken Rice</option>
                <option value="OTHER_BYPRODUCT">Other</option>
              </select>
              <select
                value={byProductForm.ownership_type}
                onChange={(e) =>
                  setByProductForm((p) => ({ ...p, ownership_type: e.target.value }))
                }
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="COMPANY_OWNED_BYPRODUCT">Company-Owned</option>
                <option value="CUSTOMER_OWNED_BYPRODUCT">Customer-Owned</option>
              </select>
              <input
                type="number"
                step="0.01"
                required
                value={byProductForm.quantity_kg}
                onChange={(e) => setByProductForm((p) => ({ ...p, quantity_kg: e.target.value }))}
                placeholder="Quantity kg *"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
              >
                + Record By-Product
              </button>
            </form>

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Code</th>
                    <th className="px-4 py-3 text-left font-semibold">Type</th>
                    <th className="px-4 py-3 text-left font-semibold">Ownership</th>
                    <th className="px-4 py-3 text-right font-semibold">Current / Orig kg</th>
                    <th className="px-4 py-3 text-left font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {byProducts.map((bp) => (
                    <tr key={bp.id}>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                        {bp.byproduct_code}
                      </td>
                      <td className="px-4 py-3 font-medium">{bp.byproduct_type}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            bp.ownership_type === 'COMPANY_OWNED_BYPRODUCT'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {bp.ownership_type === 'COMPANY_OWNED_BYPRODUCT'
                            ? 'Company'
                            : 'Customer'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <strong>{bp.current_quantity_kg}</strong> / {bp.original_quantity_kg}
                      </td>
                      <td className="px-4 py-3">{bp.status}</td>
                      <td className="px-4 py-3 text-right">
                        {Number(bp.current_quantity_kg) > 0 && (
                          <button
                            onClick={() => void handleDispatchByProduct(bp)}
                            className="text-indigo-600 hover:underline text-xs font-medium"
                          >
                            {bp.ownership_type === 'CUSTOMER_OWNED_BYPRODUCT'
                              ? 'Settle to Customer'
                              : 'Dispatch / Sell'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {byProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                        No by-product lots recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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
