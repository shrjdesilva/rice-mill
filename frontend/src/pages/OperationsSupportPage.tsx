import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { Toast, useToast } from '../components/Toast';
import { DashboardAPI, OperationsSupportAPI } from '../services/endpoints';

export default function OperationsSupportPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [tab, setTab] = useUrlTab(['suppliers', 'maintenance', 'utilities'] as const, 'suppliers');

  const [mills, setMills] = useState<Array<{ id: string; name: string }>>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [pos, setPos] = useState<any[]>([]);
  const [machines, setMachines] = useState<any[]>([]);
  const [workOrders, setWorkOrders] = useState<any[]>([]);
  const [utilities, setUtilities] = useState<any[]>([]);

  const defaultMill = localStorage.getItem('selected_mill_id') || '';

  const [supForm, setSupForm] = useState({ name: '', category: 'PACKAGING', phone: '' });
  const [poForm, setPoForm] = useState({
    mill_id: defaultMill,
    supplier_id: '',
    description: '',
    total_amount_lkr: '',
  });
  const [machineForm, setMachineForm] = useState({
    mill_id: defaultMill,
    name: '',
    machine_type: 'DEHUSKER',
  });
  const [utilForm, setUtilForm] = useState({
    mill_id: defaultMill,
    utility_type: 'ELECTRICITY',
    meter_reading_start: '',
    meter_reading_end: '',
    unit_of_measure: 'kWh',
    unit_rate_lkr: '42',
  });

  const loadAll = useCallback(async () => {
    try {
      const [mRes, sRes, poRes, mchRes, woRes, uRes] = await Promise.all([
        DashboardAPI.getOperationsOverview().catch(() => ({ data: { mills: [] } })),
        OperationsSupportAPI.listSuppliers().catch(() => ({ data: [] })),
        OperationsSupportAPI.listPurchaseOrders().catch(() => ({ data: [] })),
        OperationsSupportAPI.listMachines().catch(() => ({ data: [] })),
        OperationsSupportAPI.listWorkOrders().catch(() => ({ data: [] })),
        OperationsSupportAPI.listUtilities().catch(() => ({ data: [] })),
      ]);
      setMills(mRes.data?.mills ?? []);
      setSuppliers(Array.isArray(sRes.data) ? sRes.data : []);
      setPos(Array.isArray(poRes.data) ? poRes.data : []);
      setMachines(Array.isArray(mchRes.data) ? mchRes.data : []);
      setWorkOrders(Array.isArray(woRes.data) ? woRes.data : []);
      setUtilities(Array.isArray(uRes.data) ? uRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load operations support data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <MainLayout title="Suppliers, Maintenance & Utilities">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Suppliers, Machine Maintenance & Utilities (M17, M26, M27)
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              General supplier POs with 3-way matching, mill machinery downtime/work orders, and metered utility/energy costing
            </p>
          </div>
          <div className="flex gap-2">
            {(
              [
                ['suppliers', `Suppliers & POs (${suppliers.length})`],
                ['maintenance', `Maintenance (${machines.length})`],
                ['utilities', `Utilities (${utilities.length})`],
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

        {tab === 'suppliers' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await OperationsSupportAPI.createSupplier(supForm);
                  addToast('Supplier registered', 'success');
                  setSupForm({ name: '', category: 'PACKAGING', phone: '' });
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to register supplier', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-4 gap-2"
            >
              <input
                type="text"
                required
                value={supForm.name}
                onChange={(e) => setSupForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Supplier Name *"
                className="px-3 py-2 border rounded text-sm"
              />
              <select
                value={supForm.category}
                onChange={(e) => setSupForm((p) => ({ ...p, category: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="PACKAGING">Packaging Materials</option>
                <option value="SPARE_PARTS">Spare Parts</option>
                <option value="FUEL">Fuel & Lubricants</option>
                <option value="SERVICES">Services</option>
                <option value="GENERAL">General</option>
              </select>
              <input
                type="text"
                required
                value={supForm.phone}
                onChange={(e) => setSupForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Phone *"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Register Supplier
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="font-semibold text-gray-900 mb-2">
                Suppliers ({suppliers.length}) · Purchase Orders ({pos.length})
              </h3>
              <ul className="divide-y text-sm">
                {suppliers.map((s) => (
                  <li key={s.id} className="py-2 flex justify-between">
                    <span>
                      <strong className="font-mono text-xs text-indigo-700 mr-2">
                        {s.supplier_code}
                      </strong>
                      {s.name}
                    </span>
                    <span className="text-gray-600">
                      {s.category} · {s.phone}
                    </span>
                  </li>
                ))}
                {suppliers.length === 0 && (
                  <li className="py-4 text-gray-500">No suppliers registered yet.</li>
                )}
              </ul>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await OperationsSupportAPI.createPurchaseOrder({
                    mill_id: poForm.mill_id,
                    supplier_id: poForm.supplier_id,
                    po_date: new Date().toISOString().slice(0, 10),
                    description: poForm.description,
                    total_amount_lkr: Number(poForm.total_amount_lkr),
                  });
                  addToast('Purchase Order created (pending SoD approval)', 'success');
                  setPoForm((p) => ({ ...p, description: '', total_amount_lkr: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to create PO', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-5 gap-2"
            >
              <select
                required
                value={poForm.mill_id}
                onChange={(e) => setPoForm((p) => ({ ...p, mill_id: e.target.value }))}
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
                value={poForm.supplier_id}
                onChange={(e) => setPoForm((p) => ({ ...p, supplier_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Supplier *</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.supplier_code} — {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={poForm.description}
                onChange={(e) => setPoForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="PO Item Description *"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                required
                value={poForm.total_amount_lkr}
                onChange={(e) => setPoForm((p) => ({ ...p, total_amount_lkr: e.target.value }))}
                placeholder="Total LKR *"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Create PO
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4 overflow-x-auto">
              <h3 className="font-semibold text-gray-900 mb-3">
                Supplier Purchase Orders & 3-Way Match ({pos.length})
              </h3>
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2">PO #</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2 text-right">Amount (LKR)</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">3-Way Match</th>
                    <th className="px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pos.map((po) => (
                    <tr key={po.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-mono text-xs font-semibold text-indigo-700">
                        {po.po_number}
                      </td>
                      <td className="px-3 py-2">{String(po.po_date || '').slice(0, 10)}</td>
                      <td className="px-3 py-2">{po.description}</td>
                      <td className="px-3 py-2 text-right font-medium">
                        {Number(po.total_amount_lkr || 0).toLocaleString()}
                      </td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                          {po.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-700">
                        {po.three_way_match_status || 'PENDING'}
                      </td>
                      <td className="px-3 py-2 space-x-2">
                        {po.status === 'PENDING_APPROVAL' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await OperationsSupportAPI.approvePurchaseOrder(po.id);
                                addToast(`${po.po_number} approved`, 'success');
                                await loadAll();
                              } catch (err: any) {
                                addToast(err.response?.data?.message || 'Approval blocked (SoD)', 'error');
                              }
                            }}
                            className="px-2 py-1 text-xs bg-emerald-600 text-white rounded hover:bg-emerald-700"
                          >
                            Approve
                          </button>
                        )}
                        {po.status === 'APPROVED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const invNum = window.prompt('Supplier Invoice #:', `SINV-${po.po_number}`);
                              if (!invNum) return;
                              try {
                                await OperationsSupportAPI.threeWayMatch(po.id, {
                                  grn_received_amount_lkr: Number(po.total_amount_lkr),
                                  invoiced_amount_lkr: Number(po.total_amount_lkr),
                                });
                                addToast(`3-Way Match completed for ${po.po_number}`, 'success');
                                await loadAll();
                              } catch (err: any) {
                                addToast(err.response?.data?.message || '3-Way Match failed', 'error');
                              }
                            }}
                            className="px-2 py-1 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700"
                          >
                            3-Way Match
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {pos.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-3 py-4 text-center text-gray-500">
                        No purchase orders created yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'maintenance' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await OperationsSupportAPI.createMachine(machineForm);
                  addToast('Machine registered', 'success');
                  setMachineForm((p) => ({ ...p, name: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to register machine', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-4 gap-2"
            >
              <select
                required
                value={machineForm.mill_id}
                onChange={(e) => setMachineForm((p) => ({ ...p, mill_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Select Mill *</option>
                {mills.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={machineForm.name}
                onChange={(e) => setMachineForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Machine Name *"
                className="px-3 py-2 border rounded text-sm"
              />
              <select
                value={machineForm.machine_type}
                onChange={(e) => setMachineForm((p) => ({ ...p, machine_type: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="CLEANER">Cleaner</option>
                <option value="DRYER">Dryer</option>
                <option value="DEHUSKER">Dehusker</option>
                <option value="WHITENER">Whitener</option>
                <option value="POLISHER">Polisher</option>
                <option value="COLOR_SORTER">Color Sorter</option>
                <option value="BOILER">Boiler</option>
                <option value="PACKING_LINE">Packing Line</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Register Machine
              </button>
            </form>

            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="font-semibold text-gray-900 mb-2">
                Machines ({machines.length}) · Work Orders ({workOrders.length})
              </h3>
              <ul className="divide-y text-sm">
                {machines.map((m) => (
                  <li key={m.id} className="py-2 flex justify-between">
                    <span>
                      <strong className="font-mono text-xs text-indigo-700 mr-2">
                        {m.machine_code}
                      </strong>
                      {m.name} ({m.machine_type})
                    </span>
                    <span className="font-semibold text-gray-700">{m.status}</span>
                  </li>
                ))}
                {machines.length === 0 && (
                  <li className="py-4 text-gray-500">No mill machines registered yet.</li>
                )}
              </ul>
            </div>
          </div>
        )}

        {tab === 'utilities' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await OperationsSupportAPI.recordUtility({
                    mill_id: utilForm.mill_id,
                    log_date: new Date().toISOString().slice(0, 10),
                    utility_type: utilForm.utility_type,
                    meter_reading_start: Number(utilForm.meter_reading_start),
                    meter_reading_end: Number(utilForm.meter_reading_end),
                    unit_of_measure: utilForm.unit_of_measure,
                    unit_rate_lkr: Number(utilForm.unit_rate_lkr),
                  });
                  addToast('Utility meter consumption logged', 'success');
                  setUtilForm((p) => ({ ...p, meter_reading_start: '', meter_reading_end: '' }));
                  await loadAll();
                } catch (err: any) {
                  addToast(err.response?.data?.message || 'Failed to log utility', 'error');
                }
              }}
              className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <select
                required
                value={utilForm.mill_id}
                onChange={(e) => setUtilForm((p) => ({ ...p, mill_id: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="">Mill *</option>
                {mills.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                value={utilForm.utility_type}
                onChange={(e) => setUtilForm((p) => ({ ...p, utility_type: e.target.value }))}
                className="px-3 py-2 border rounded text-sm"
              >
                <option value="ELECTRICITY">Electricity</option>
                <option value="FUEL">Fuel</option>
                <option value="BOILER">Boiler</option>
                <option value="WATER">Water</option>
              </select>
              <input
                type="number"
                step="0.01"
                required
                value={utilForm.meter_reading_start}
                onChange={(e) =>
                  setUtilForm((p) => ({ ...p, meter_reading_start: e.target.value }))
                }
                placeholder="Start Meter *"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                required
                value={utilForm.meter_reading_end}
                onChange={(e) => setUtilForm((p) => ({ ...p, meter_reading_end: e.target.value }))}
                placeholder="End Meter *"
                className="px-3 py-2 border rounded text-sm"
              />
              <input
                type="number"
                step="0.01"
                required
                value={utilForm.unit_rate_lkr}
                onChange={(e) => setUtilForm((p) => ({ ...p, unit_rate_lkr: e.target.value }))}
                placeholder="Rate LKR/unit"
                className="px-3 py-2 border rounded text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                + Log Meter
              </button>
            </form>

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Date</th>
                    <th className="px-4 py-3 text-left font-semibold">Utility</th>
                    <th className="px-4 py-3 text-right font-semibold">Consumption</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Cost (LKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {utilities.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">{u.log_date}</td>
                      <td className="px-4 py-3 font-medium">{u.utility_type}</td>
                      <td className="px-4 py-3 text-right">
                        {u.consumption_units} {u.unit_of_measure}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        LKR {Number(u.total_cost_lkr).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {utilities.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                        No utility logs recorded yet.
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
