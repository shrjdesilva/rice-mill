import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Modal } from '../components/Modal';
import { Toast, useToast } from '../components/Toast';
import { FarmersAPI } from '../services/endpoints';
import { useAuthStore } from '../hooks/useAuthStore';
import { FarmerEnterpriseHub } from '../components/FarmerEnterpriseHub';

interface Farm {
  id: string;
  farm_code: string;
  farm_name: string;
  location_village?: string | null;
  district?: string | null;
  gps_latitude?: string | null;
  gps_longitude?: string | null;
  land_area_acres?: string | null;
  primary_variety?: string | null;
  expected_harvest_date?: string | null;
  expected_quantity_kg?: string | null;
  status: string;
}

interface Farmer {
  id: string;
  farmer_code: string;
  full_name: string;
  nic_number?: string | null;
  phone: string;
  district?: string | null;
  address?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  preferred_payment_method: string;
  status: string;
  farms?: Farm[];
}

export default function FarmersPage() {
  const { hasPermission } = useAuthStore();
  const { toasts, addToast, removeToast } = useToast();

  const canCreate = hasPermission('procurement', 'create');
  const canEdit = hasPermission('procurement', 'edit');

  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const [isFarmerModalOpen, setIsFarmerModalOpen] = useState(false);
  const [editingFarmer, setEditingFarmer] = useState<Farmer | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [farmerForm, setFarmerForm] = useState({
    full_name: '',
    nic_number: '',
    phone: '',
    address: '',
    district: '',
    bank_name: '',
    bank_account_number: '',
    preferred_payment_method: 'CASH',
  });

  const [selectedFarmerForFarms, setSelectedFarmerForFarms] = useState<Farmer | null>(null);
  const [farmForm, setFarmForm] = useState({
    farm_name: '',
    location_village: '',
    district: '',
    gps_latitude: '',
    gps_longitude: '',
    land_area_acres: '',
    primary_variety: '',
    expected_harvest_date: '',
    expected_quantity_kg: '',
  });

  const loadFarmers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await FarmersAPI.listFarmers({
        page: 1,
        limit: 50,
        search: search.trim() || undefined,
      });
      setFarmers(res.data?.data ?? []);
      setTotal(res.data?.total ?? 0);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load farmers', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, addToast]);

  useEffect(() => {
    void loadFarmers();
  }, [loadFarmers]);

  const openCreateFarmer = () => {
    setEditingFarmer(null);
    setDuplicateWarning(null);
    setFarmerForm({
      full_name: '',
      nic_number: '',
      phone: '',
      address: '',
      district: '',
      bank_name: '',
      bank_account_number: '',
      preferred_payment_method: 'CASH',
    });
    setIsFarmerModalOpen(true);
  };

  const openEditFarmer = (farmer: Farmer) => {
    setEditingFarmer(farmer);
    setDuplicateWarning(null);
    setFarmerForm({
      full_name: farmer.full_name,
      nic_number: farmer.nic_number || '',
      phone: farmer.phone,
      address: farmer.address || '',
      district: farmer.district || '',
      bank_name: farmer.bank_name || '',
      bank_account_number: farmer.bank_account_number || '',
      preferred_payment_method: farmer.preferred_payment_method || 'CASH',
    });
    setIsFarmerModalOpen(true);
  };

  const handleCheckDuplicate = async () => {
    try {
      const res = await FarmersAPI.checkDuplicate({
        nic_number: farmerForm.nic_number || undefined,
        phone: farmerForm.phone || undefined,
        full_name: farmerForm.full_name || undefined,
      });
      if (res.data?.is_duplicate) {
        const match = res.data.matches[0];
        setDuplicateWarning(
          `Possible duplicate found: ${match.farmer_code} (${match.full_name} · ${match.phone})`,
        );
      } else {
        setDuplicateWarning(null);
        addToast('No duplicate farmer found', 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Duplicate check failed', 'error');
    }
  };

  const handleSaveFarmer = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      full_name: farmerForm.full_name.trim(),
      nic_number: farmerForm.nic_number.trim() || undefined,
      phone: farmerForm.phone.trim(),
      address: farmerForm.address.trim() || undefined,
      district: farmerForm.district.trim() || undefined,
      bank_name: farmerForm.bank_name.trim() || undefined,
      bank_account_number: farmerForm.bank_account_number.trim() || undefined,
      preferred_payment_method: farmerForm.preferred_payment_method,
    };

    try {
      if (editingFarmer) {
        await FarmersAPI.updateFarmer(editingFarmer.id, payload);
        addToast('Farmer profile updated', 'success');
      } else {
        const res = await FarmersAPI.createFarmer(payload);
        addToast(`Farmer registered with permanent ID ${res.data?.farmer_code}`, 'success');
      }
      setIsFarmerModalOpen(false);
      await loadFarmers();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to save farmer', 'error');
    }
  };

  const handleCreateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmerForFarms) return;
    try {
      await FarmersAPI.createFarm(selectedFarmerForFarms.id, {
        farm_name: farmForm.farm_name.trim(),
        location_village: farmForm.location_village.trim() || undefined,
        district: farmForm.district.trim() || undefined,
        gps_latitude: farmForm.gps_latitude ? Number(farmForm.gps_latitude) : undefined,
        gps_longitude: farmForm.gps_longitude ? Number(farmForm.gps_longitude) : undefined,
        land_area_acres: farmForm.land_area_acres ? Number(farmForm.land_area_acres) : undefined,
        primary_variety: farmForm.primary_variety.trim() || undefined,
        expected_harvest_date: farmForm.expected_harvest_date || undefined,
        expected_quantity_kg: farmForm.expected_quantity_kg
          ? Number(farmForm.expected_quantity_kg)
          : undefined,
      });
      addToast('Farm registered under farmer', 'success');
      setFarmForm({
        farm_name: '',
        location_village: '',
        district: '',
        gps_latitude: '',
        gps_longitude: '',
        land_area_acres: '',
        primary_variety: '',
        expected_harvest_date: '',
        expected_quantity_kg: '',
      });
      const updated = await FarmersAPI.getFarmer(selectedFarmerForFarms.id);
      setSelectedFarmerForFarms(updated.data);
      await loadFarmers();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to add farm', 'error');
    }
  };

  return (
    <MainLayout title="Farmers & Farms">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Farmer & Farm Directory (M11)</h2>
            <p className="text-sm text-gray-600 mt-1">
              Permanent Farmer IDs, duplicate NIC/phone prevention, farm GPS & expected harvest tracking
            </p>
          </div>
          {canCreate && (
            <button
              onClick={openCreateFarmer}
              className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
            >
              + Register Farmer
            </button>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-4 flex gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Farmer ID (FRM-...), name, NIC, or phone..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <button
            onClick={() => void loadFarmers()}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
          >
            Search
          </button>
        </div>

        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <div className="px-5 py-3 border-b text-sm font-semibold text-gray-700">
            Registered Farmers ({total})
          </div>
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Farmer ID</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Full Name</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">NIC</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Phone</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">District</th>
                <th className="px-4 py-3 text-center font-semibold text-gray-700">Farms</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    Loading farmers...
                  </td>
                </tr>
              ) : farmers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    No farmers registered yet.
                  </td>
                </tr>
              ) : (
                farmers.map((f) => (
                  <tr key={f.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                      {f.farmer_code}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">{f.full_name}</td>
                    <td className="px-4 py-3 text-gray-600">{f.nic_number || '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{f.phone}</td>
                    <td className="px-4 py-3 text-gray-600">{f.district || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => setSelectedFarmerForFarms(f)}
                        className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100"
                      >
                        {f.farms?.length ?? 0} Farms
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {canEdit && (
                        <button
                          onClick={() => openEditFarmer(f)}
                          className="text-indigo-600 hover:underline text-xs font-medium"
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <FarmerEnterpriseHub
          farmers={farmers}
          onNotify={(msg, type) => addToast(msg, type)}
          onRefreshFarmers={() => void loadFarmers()}
        />
      </div>

      <Modal
        isOpen={isFarmerModalOpen}
        onClose={() => setIsFarmerModalOpen(false)}
        title={editingFarmer ? `Edit Farmer ${editingFarmer.farmer_code}` : 'Register New Farmer'}
        onSubmit={handleSaveFarmer}
        submitLabel={editingFarmer ? 'Update Farmer' : 'Register Farmer'}
        size="lg"
      >
        <div className="space-y-3">
          {duplicateWarning && (
            <div className="p-3 bg-amber-50 border border-amber-300 text-amber-800 rounded text-sm">
              ⚠️ {duplicateWarning}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={farmerForm.full_name}
              onChange={(e) => setFarmerForm((p) => ({ ...p, full_name: e.target.value }))}
              placeholder="Full Name *"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={farmerForm.nic_number}
              onChange={(e) => setFarmerForm((p) => ({ ...p, nic_number: e.target.value }))}
              placeholder="NIC Number (e.g. 851234567V)"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              required
              value={farmerForm.phone}
              onChange={(e) => setFarmerForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="Phone Number *"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={farmerForm.district}
              onChange={(e) => setFarmerForm((p) => ({ ...p, district: e.target.value }))}
              placeholder="District (e.g. Polonnaruwa)"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <input
            type="text"
            value={farmerForm.address}
            onChange={(e) => setFarmerForm((p) => ({ ...p, address: e.target.value }))}
            placeholder="Address"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={farmerForm.bank_name}
              onChange={(e) => setFarmerForm((p) => ({ ...p, bank_name: e.target.value }))}
              placeholder="Bank Name"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={farmerForm.bank_account_number}
              onChange={(e) =>
                setFarmerForm((p) => ({ ...p, bank_account_number: e.target.value }))
              }
              placeholder="Account Number"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <select
              value={farmerForm.preferred_payment_method}
              onChange={(e) =>
                setFarmerForm((p) => ({ ...p, preferred_payment_method: e.target.value }))
              }
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
            </select>
          </div>
          {!editingFarmer && (
            <button
              type="button"
              onClick={() => void handleCheckDuplicate()}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Check for duplicate NIC / phone before registering
            </button>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(selectedFarmerForFarms)}
        onClose={() => setSelectedFarmerForFarms(null)}
        title={
          selectedFarmerForFarms
            ? `Farms – ${selectedFarmerForFarms.farmer_code} (${selectedFarmerForFarms.full_name})`
            : 'Farms'
        }
        size="xl"
      >
        {selectedFarmerForFarms && (
          <div className="space-y-4">
            <div className="space-y-2">
              {(selectedFarmerForFarms.farms ?? []).length === 0 ? (
                <p className="text-sm text-gray-500">No farms registered for this farmer yet.</p>
              ) : (
                (selectedFarmerForFarms.farms ?? []).map((farm) => (
                  <div
                    key={farm.id}
                    className="p-3 border border-gray-200 rounded-lg flex flex-wrap justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-mono text-xs text-indigo-700 mr-2">
                        {farm.farm_code}
                      </span>
                      <span className="font-semibold text-gray-900">{farm.farm_name}</span>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {farm.location_village || '—'} · {farm.district || '—'} · Variety:{' '}
                        {farm.primary_variety || '—'} · Acres: {farm.land_area_acres || '—'}
                      </p>
                    </div>
                    <div className="text-right text-xs text-gray-600">
                      <div>Expected: {farm.expected_quantity_kg || '—'} kg</div>
                      <div>Harvest: {farm.expected_harvest_date || '—'}</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {canCreate && (
              <form onSubmit={handleCreateFarm} className="border-t pt-4 space-y-3">
                <h4 className="font-semibold text-sm text-gray-900">Register New Farm</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={farmForm.farm_name}
                    onChange={(e) => setFarmForm((p) => ({ ...p, farm_name: e.target.value }))}
                    placeholder="Farm Name *"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="text"
                    value={farmForm.location_village}
                    onChange={(e) =>
                      setFarmForm((p) => ({ ...p, location_village: e.target.value }))
                    }
                    placeholder="Village / Track"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="text"
                    value={farmForm.primary_variety}
                    onChange={(e) =>
                      setFarmForm((p) => ({ ...p, primary_variety: e.target.value }))
                    }
                    placeholder="Primary Variety (e.g. Keeri Samba)"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={farmForm.land_area_acres}
                    onChange={(e) =>
                      setFarmForm((p) => ({ ...p, land_area_acres: e.target.value }))
                    }
                    placeholder="Area (Acres)"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="date"
                    value={farmForm.expected_harvest_date}
                    onChange={(e) =>
                      setFarmForm((p) => ({ ...p, expected_harvest_date: e.target.value }))
                    }
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={farmForm.expected_quantity_kg}
                    onChange={(e) =>
                      setFarmForm((p) => ({ ...p, expected_quantity_kg: e.target.value }))
                    }
                    placeholder="Expected Qty (kg)"
                    className="px-3 py-2 border rounded text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
                >
                  + Add Farm
                </button>
              </form>
            )}
          </div>
        )}
      </Modal>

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
