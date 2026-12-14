import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { BranchWarehouseAPI, MillAPI } from '../services/endpoints';
import { Toast, useToast } from '../components/Toast';

interface MillOption {
  id: string;
  name: string;
}

interface BranchRow {
  id: string;
  mill_id: string;
  name: string;
  address?: string;
  status: string;
  mill?: { name?: string };
}

interface WarehouseRow {
  id: string;
  branch_id: string;
  name: string;
  warehouse_type: string;
  address?: string;
  capacity_kg?: number;
  status: string;
  branch?: { name?: string; mill?: { name?: string } };
}

const WAREHOUSE_TYPES = [
  'PADDY',
  'FINISHED_GOODS',
  'BY_PRODUCT',
  'PACKAGING',
  'QUARANTINE',
  'SPARE_PARTS',
];

export default function WarehousesBranchesPage() {
  const { toasts, addToast, removeToast } = useToast();
  const [mills, setMills] = useState<MillOption[]>([]);
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseRow[]>([]);
  const [loading, setLoading] = useState(false);

  const [branchForm, setBranchForm] = useState({ mill_id: '', name: '', address: '' });
  const [warehouseForm, setWarehouseForm] = useState({
    branch_id: '',
    name: '',
    warehouse_type: 'PADDY',
    address: '',
    capacity_kg: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [millsRes, branchesRes, warehousesRes] = await Promise.all([
        MillAPI.listMills(),
        BranchWarehouseAPI.listBranches(),
        BranchWarehouseAPI.listWarehouses(),
      ]);
      const millList = Array.isArray(millsRes.data) ? millsRes.data : [];
      const branchList = Array.isArray(branchesRes.data) ? branchesRes.data : [];
      const warehouseList = Array.isArray(warehousesRes.data) ? warehousesRes.data : [];
      setMills(millList.map((m: any) => ({ id: m.id, name: m.name })));
      setBranches(branchList);
      setWarehouses(warehouseList);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load branches and warehouses', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchForm.mill_id || !branchForm.name.trim()) return;
    try {
      await BranchWarehouseAPI.createBranch({
        mill_id: branchForm.mill_id,
        name: branchForm.name.trim(),
        address: branchForm.address.trim() || undefined,
      });
      setBranchForm({ mill_id: branchForm.mill_id, name: '', address: '' });
      addToast('Branch created', 'success');
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to create branch', 'error');
    }
  };

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseForm.branch_id || !warehouseForm.name.trim()) return;
    try {
      await BranchWarehouseAPI.createWarehouse({
        branch_id: warehouseForm.branch_id,
        name: warehouseForm.name.trim(),
        warehouse_type: warehouseForm.warehouse_type,
        address: warehouseForm.address.trim() || undefined,
        capacity_kg: warehouseForm.capacity_kg ? Number(warehouseForm.capacity_kg) : undefined,
      });
      setWarehouseForm({
        branch_id: warehouseForm.branch_id,
        name: '',
        warehouse_type: 'PADDY',
        address: '',
        capacity_kg: '',
      });
      addToast('Warehouse created', 'success');
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to create warehouse', 'error');
    }
  };

  return (
    <MainLayout title="Branches & Warehouses">
      <div className="space-y-8">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Branches & Warehouses (M02–M03)</h2>
          <p className="text-sm text-gray-600 mt-1">
            Configure mill branches and storage warehouses for paddy, finished goods, by-products, packaging, and quarantine stock
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateBranch} className="bg-white rounded-lg shadow p-5 space-y-3">
            <h3 className="font-semibold text-gray-900">Add Branch</h3>
            <select
              value={branchForm.mill_id}
              onChange={(e) => setBranchForm((p) => ({ ...p, mill_id: e.target.value }))}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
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
              value={branchForm.name}
              onChange={(e) => setBranchForm((p) => ({ ...p, name: e.target.value }))}
              required
              placeholder="Branch name *"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={branchForm.address}
              onChange={(e) => setBranchForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="Address"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
            >
              + Create Branch
            </button>
          </form>

          <form onSubmit={handleCreateWarehouse} className="bg-white rounded-lg shadow p-5 space-y-3">
            <h3 className="font-semibold text-gray-900">Add Warehouse</h3>
            <select
              value={warehouseForm.branch_id}
              onChange={(e) => setWarehouseForm((p) => ({ ...p, branch_id: e.target.value }))}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">Select Branch *</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.mill?.name ? `(${b.mill.name})` : ''}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={warehouseForm.name}
                onChange={(e) => setWarehouseForm((p) => ({ ...p, name: e.target.value }))}
                required
                placeholder="Warehouse name *"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <select
                value={warehouseForm.warehouse_type}
                onChange={(e) =>
                  setWarehouseForm((p) => ({ ...p, warehouse_type: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                {WAREHOUSE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={warehouseForm.address}
                onChange={(e) => setWarehouseForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="Location / Zone"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                value={warehouseForm.capacity_kg}
                onChange={(e) => setWarehouseForm((p) => ({ ...p, capacity_kg: e.target.value }))}
                placeholder="Capacity (kg)"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
            >
              + Create Warehouse
            </button>
          </form>
        </div>

        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <div className="px-5 py-3 border-b font-semibold text-gray-900">
            Warehouses ({warehouses.length})
          </div>
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Warehouse</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Type</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Branch / Mill</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Capacity (kg)</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : warehouses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                    No warehouses configured yet.
                  </td>
                </tr>
              ) : (
                warehouses.map((wh) => (
                  <tr key={wh.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{wh.name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded text-xs font-medium bg-indigo-50 text-indigo-700">
                        {wh.warehouse_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {wh.branch?.name || '—'}
                      {wh.branch?.mill?.name ? ` · ${wh.branch.mill.name}` : ''}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      {wh.capacity_kg != null ? Number(wh.capacity_kg).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{wh.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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
