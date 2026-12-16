import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { Toast, useToast } from '../components/Toast';
import {
  DashboardAPI,
  FarmersAPI,
  PaddyPricingAPI,
  ProcurementAPI,
} from '../services/endpoints';
import { useAuthStore } from '../hooks/useAuthStore';
import { ProcurementEnterpriseHub } from '../components/ProcurementEnterpriseHub';
import { WeighbridgeHardwareHub } from '../components/WeighbridgeHardwareHub';
import { FleetTransportHub } from '../components/FleetTransportHub';

export default function ProcurementPage() {
  const { user, hasPermission } = useAuthStore();
  const { toasts, addToast, removeToast } = useToast();

  const canCreate = hasPermission('procurement', 'create');
  const canApprove = hasPermission('procurement', 'approve');
  const canVerify = hasPermission('procurement', 'verify');

  const [tab, setTab] = useUrlTab(['purchases', 'weighbridge', 'fleet'] as const, 'purchases');
  const [mills, setMills] = useState<Array<{ id: string; name: string }>>([]);
  const [farmers, setFarmers] = useState<Array<{ id: string; farmer_code: string; full_name: string }>>([]);
  const [varieties, setVarieties] = useState<Array<{ id: string; variety_code: string; name: string }>>([]);

  const [purchases, setPurchases] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);

  const today = new Date().toISOString().slice(0, 10);
  const [purchaseForm, setPurchaseForm] = useState({
    mill_id: localStorage.getItem('selected_mill_id') || '',
    procurement_mode: 'MILL_GATE',
    purchase_date: today,
    farmer_id: '',
    variety_id: '',
    quality_grade: 'STANDARD',
    gross_weight_kg: '',
    tare_weight_kg: '',
    moisture_percent: '15',
    foreign_matter_percent: '0.5',
    target_warehouse: 'Main Paddy Warehouse',
  });

  const [ticketForm, setTicketForm] = useState({
    mill_id: localStorage.getItem('selected_mill_id') || '',
    vehicle_number: '',
    driver_name: '',
    gross_weight_kg: '',
    tare_weight_kg: '',
  });

  const [vehicleForm, setVehicleForm] = useState({
    registration_number: '',
    vehicle_type: 'LORRY',
    ownership_type: 'COMPANY_OWNED',
    capacity_kg: '',
  });
  const [driverForm, setDriverForm] = useState({
    full_name: '',
    license_number: '',
    phone: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [
        millsRes,
        farmersRes,
        varietiesRes,
        purchasesRes,
        ticketsRes,
        devicesRes,
        vehiclesRes,
        driversRes,
        tripsRes,
      ] = await Promise.all([
        DashboardAPI.getOperationsOverview().catch(() => ({ data: { mills: [] } })),
        FarmersAPI.listFarmers({ page: 1, limit: 100 }).catch(() => ({ data: { data: [] } })),
        PaddyPricingAPI.listVarieties().catch(() => ({ data: [] })),
        ProcurementAPI.listPurchases().catch(() => ({ data: [] })),
        ProcurementAPI.listTickets().catch(() => ({ data: [] })),
        ProcurementAPI.listDevices().catch(() => ({ data: [] })),
        ProcurementAPI.listVehicles().catch(() => ({ data: [] })),
        ProcurementAPI.listDrivers().catch(() => ({ data: [] })),
        ProcurementAPI.listTrips().catch(() => ({ data: [] })),
      ]);

      const millList = millsRes.data?.mills ?? [];
      setMills(millList);
      setFarmers(farmersRes.data?.data ?? []);
      setVarieties(Array.isArray(varietiesRes.data) ? varietiesRes.data : []);
      setPurchases(Array.isArray(purchasesRes.data) ? purchasesRes.data : []);
      setTickets(Array.isArray(ticketsRes.data) ? ticketsRes.data : []);
      setDevices(Array.isArray(devicesRes.data) ? devicesRes.data : []);
      setVehicles(Array.isArray(vehiclesRes.data) ? vehiclesRes.data : []);
      setDrivers(Array.isArray(driversRes.data) ? driversRes.data : []);
      setTrips(Array.isArray(tripsRes.data) ? tripsRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load procurement data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await ProcurementAPI.createPurchase({
        ...purchaseForm,
        gross_weight_kg: Number(purchaseForm.gross_weight_kg),
        tare_weight_kg: Number(purchaseForm.tare_weight_kg),
        moisture_percent: Number(purchaseForm.moisture_percent),
        foreign_matter_percent: Number(purchaseForm.foreign_matter_percent || 0),
      });
      addToast(
        `Purchase ${res.data?.purchase_number} submitted (Net Payable: LKR ${res.data?.net_payable_lkr})`,
        'success',
      );
      setPurchaseForm((p) => ({ ...p, gross_weight_kg: '', tare_weight_kg: '' }));
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to create paddy purchase', 'error');
    }
  };

  const handleReviewPurchase = async (id: string, action: 'approve' | 'reject') => {
    const notes = window.prompt(
      action === 'approve'
        ? 'Approval notes (approving posts accepted paddy to inventory):'
        : 'Rejection reason:',
    );
    if (!notes || !notes.trim()) return;
    try {
      if (action === 'approve') {
        await ProcurementAPI.approvePurchase(id, notes.trim());
        addToast('Purchase approved & posted to Company Paddy Inventory', 'success');
      } else {
        await ProcurementAPI.rejectPurchase(id, notes.trim());
        addToast('Purchase rejected', 'success');
      }
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Purchase review failed', 'error');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await ProcurementAPI.createTicket({
        mill_id: ticketForm.mill_id,
        vehicle_number: ticketForm.vehicle_number,
        driver_name: ticketForm.driver_name || undefined,
        gross_weight_kg: Number(ticketForm.gross_weight_kg),
        tare_weight_kg: ticketForm.tare_weight_kg ? Number(ticketForm.tare_weight_kg) : undefined,
      });
      addToast(`Weighbridge ticket ${res.data?.ticket_number} recorded`, 'success');
      setTicketForm((p) => ({ ...p, vehicle_number: '', gross_weight_kg: '', tare_weight_kg: '' }));
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to record ticket', 'error');
    }
  };

  const handleCompleteTare = async (id: string) => {
    const val = window.prompt('Enter Tare Weight (kg):');
    if (!val || Number.isNaN(Number(val))) return;
    try {
      await ProcurementAPI.completeTicketTare(id, Number(val));
      addToast('Tare weight recorded & Net weight computed', 'success');
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to complete tare', 'error');
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ProcurementAPI.createVehicle({
        registration_number: vehicleForm.registration_number,
        vehicle_type: vehicleForm.vehicle_type,
        ownership_type: vehicleForm.ownership_type,
        capacity_kg: vehicleForm.capacity_kg ? Number(vehicleForm.capacity_kg) : undefined,
      });
      addToast('Vehicle registered', 'success');
      setVehicleForm({
        registration_number: '',
        vehicle_type: 'LORRY',
        ownership_type: 'COMPANY_OWNED',
        capacity_kg: '',
      });
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to register vehicle', 'error');
    }
  };

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ProcurementAPI.createDriver(driverForm);
      addToast('Driver registered', 'success');
      setDriverForm({ full_name: '', license_number: '', phone: '' });
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to register driver', 'error');
    }
  };

  const liveNetKg =
    Number(purchaseForm.gross_weight_kg || 0) - Number(purchaseForm.tare_weight_kg || 0);

  return (
    <MainLayout title="Procurement, Weighbridge & Fleet">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Paddy Procurement, Weighbridge & Fleet (M13–M15)
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Field collection & mill-gate purchasing, immutable weighbridge tickets (Gross − Tare), and fleet management
            </p>
          </div>
          <div className="flex gap-2">
            {(
              [
                ['purchases', `Paddy Purchases (${purchases.length})`],
                ['weighbridge', `Weighbridge (${tickets.length})`],
                ['fleet', `Fleet & Trips (${vehicles.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  tab === key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'purchases' && (
          <div className="space-y-4">
            {canCreate && (
              <form
                onSubmit={handleCreatePurchase}
                className="bg-white rounded-lg shadow p-5 space-y-3"
              >
                <h3 className="font-semibold text-gray-900">Record Paddy Purchase</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <select
                    required
                    value={purchaseForm.mill_id}
                    onChange={(e) => setPurchaseForm((p) => ({ ...p, mill_id: e.target.value }))}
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
                    value={purchaseForm.procurement_mode}
                    onChange={(e) =>
                      setPurchaseForm((p) => ({ ...p, procurement_mode: e.target.value }))
                    }
                    className="px-3 py-2 border rounded text-sm"
                  >
                    <option value="MILL_GATE">Mill-Gate Purchase</option>
                    <option value="FIELD_COLLECTION">Field Collection</option>
                  </select>
                  <select
                    required
                    value={purchaseForm.farmer_id}
                    onChange={(e) => setPurchaseForm((p) => ({ ...p, farmer_id: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  >
                    <option value="">Select Farmer *</option>
                    {farmers.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.farmer_code} – {f.full_name}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={purchaseForm.variety_id}
                    onChange={(e) => setPurchaseForm((p) => ({ ...p, variety_id: e.target.value }))}
                    className="px-3 py-2 border rounded text-sm"
                  >
                    <option value="">Select Variety *</option>
                    {varieties.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.variety_code} – {v.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={purchaseForm.gross_weight_kg}
                    onChange={(e) =>
                      setPurchaseForm((p) => ({ ...p, gross_weight_kg: e.target.value }))
                    }
                    placeholder="Gross Weight (kg) *"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={purchaseForm.tare_weight_kg}
                    onChange={(e) =>
                      setPurchaseForm((p) => ({ ...p, tare_weight_kg: e.target.value }))
                    }
                    placeholder="Tare Weight (kg) *"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={purchaseForm.moisture_percent}
                    onChange={(e) =>
                      setPurchaseForm((p) => ({ ...p, moisture_percent: e.target.value }))
                    }
                    placeholder="Moisture (%) *"
                    className="px-3 py-2 border rounded text-sm"
                  />
                  <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border rounded text-sm">
                    <span className="text-gray-600">Net kg:</span>
                    <span className="font-bold text-indigo-700">
                      {liveNetKg > 0 ? liveNetKg.toFixed(2) : '0.00'}
                    </span>
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
                >
                  Submit Purchase for Approval
                </button>
              </form>
            )}

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Purchase #</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Farmer</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Variety</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">
                      Net / Payable kg
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">
                      Net Payable (LKR)
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                        No paddy purchases recorded yet.
                      </td>
                    </tr>
                  ) : (
                    purchases.map((p) => {
                      const isSelf = p.submitted_by === user?.id;
                      return (
                        <tr key={p.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                            {p.purchase_number}
                            <div className="text-[11px] text-gray-400">{p.procurement_mode}</div>
                          </td>
                          <td className="px-4 py-3 text-gray-900">
                            {p.farmer?.farmer_code} – {p.farmer?.full_name}
                          </td>
                          <td className="px-4 py-3 text-gray-700">{p.variety?.name || '—'}</td>
                          <td className="px-4 py-3 text-right text-gray-700">
                            {p.net_weight_kg} / <strong>{p.payable_weight_kg}</strong>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                            LKR {Number(p.net_payable_lkr).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                              {p.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {(p.status === 'SUBMITTED' || p.status === 'VERIFIED') &&
                            canApprove &&
                            !isSelf ? (
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => void handleReviewPurchase(p.id, 'approve')}
                                  className="px-2.5 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                                >
                                  Approve & Post
                                </button>
                                <button
                                  onClick={() => void handleReviewPurchase(p.id, 'reject')}
                                  className="px-2.5 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : p.status === 'SUBMITTED' && isSelf ? (
                              <span className="text-xs text-amber-700">Self-approval blocked</span>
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

            <WeighbridgeHardwareHub
              mills={mills}
              onNotify={(msg, type) => addToast(msg, type)}
              onRefresh={() => void loadAll()}
            />
          </div>
        )}

        {tab === 'weighbridge' && (
          <div className="space-y-4">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              <strong>XK315A RS232 Hardware Notice:</strong> Physical XK315A serial protocol verification is pending live hardware connection ({devices.length} configured device(s)). Authorized manual weighbridge tickets are fully audited and immutable once completed.
            </div>

            {canCreate && (
              <form
                onSubmit={handleCreateTicket}
                className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-6 gap-2"
              >
                <select
                  required
                  value={ticketForm.mill_id}
                  onChange={(e) => setTicketForm((p) => ({ ...p, mill_id: e.target.value }))}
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
                  value={ticketForm.vehicle_number}
                  onChange={(e) =>
                    setTicketForm((p) => ({ ...p, vehicle_number: e.target.value }))
                  }
                  placeholder="Vehicle # (e.g. WP-LA-1234)"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="text"
                  value={ticketForm.driver_name}
                  onChange={(e) => setTicketForm((p) => ({ ...p, driver_name: e.target.value }))}
                  placeholder="Driver Name"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  required
                  value={ticketForm.gross_weight_kg}
                  onChange={(e) =>
                    setTicketForm((p) => ({ ...p, gross_weight_kg: e.target.value }))
                  }
                  placeholder="Gross kg *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  value={ticketForm.tare_weight_kg}
                  onChange={(e) =>
                    setTicketForm((p) => ({ ...p, tare_weight_kg: e.target.value }))
                  }
                  placeholder="Tare kg (optional)"
                  className="px-3 py-2 border rounded text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
                >
                  + Capture Ticket
                </button>
              </form>
            )}

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Ticket #</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Vehicle</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Gross kg</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Tare kg</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Net kg</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tickets.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                        No weighbridge tickets recorded yet.
                      </td>
                    </tr>
                  ) : (
                    tickets.map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                          {t.ticket_number}
                        </td>
                        <td className="px-4 py-3 text-gray-900">{t.vehicle_number}</td>
                        <td className="px-4 py-3 text-right">{t.gross_weight_kg}</td>
                        <td className="px-4 py-3 text-right">{t.tare_weight_kg ?? '—'}</td>
                        <td className="px-4 py-3 text-right font-bold text-gray-900">
                          {t.net_weight_kg ?? '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                            {t.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          {t.status === 'OPEN_GROSS' && (
                            <button
                              onClick={() => void handleCompleteTare(t.id)}
                              className="text-indigo-600 hover:underline text-xs font-medium"
                            >
                              Complete Tare
                            </button>
                          )}
                          {t.status === 'COMPLETED' && canVerify && (
                            <button
                              onClick={async () => {
                                await ProcurementAPI.verifyTicket(t.id);
                                addToast('Ticket verified', 'success');
                                await loadAll();
                              }}
                              className="text-emerald-600 hover:underline text-xs font-medium"
                            >
                              Verify
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <WeighbridgeHardwareHub
              mills={mills}
              onNotify={(msg, type) => addToast(msg, type)}
              onRefresh={() => void loadAll()}
            />
          </div>
        )}

        {tab === 'fleet' && (
          <div className="space-y-4">
            {canCreate && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <form
                  onSubmit={handleCreateVehicle}
                  className="bg-white rounded-lg shadow p-5 space-y-3"
                >
                  <h3 className="font-semibold text-gray-900">Register Vehicle</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={vehicleForm.registration_number}
                      onChange={(e) =>
                        setVehicleForm((p) => ({ ...p, registration_number: e.target.value }))
                      }
                      placeholder="Reg # (e.g. WP-LA-1234)"
                      className="px-3 py-2 border rounded text-sm"
                    />
                    <select
                      value={vehicleForm.vehicle_type}
                      onChange={(e) =>
                        setVehicleForm((p) => ({ ...p, vehicle_type: e.target.value }))
                      }
                      className="px-3 py-2 border rounded text-sm"
                    >
                      <option value="LORRY">Lorry</option>
                      <option value="TRACTOR">Tractor</option>
                      <option value="TIPPER">Tipper</option>
                      <option value="VAN">Van</option>
                      <option value="EXTERNAL_HIRED">External Hired</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
                  >
                    + Register Vehicle
                  </button>
                </form>

                <form
                  onSubmit={handleCreateDriver}
                  className="bg-white rounded-lg shadow p-5 space-y-3"
                >
                  <h3 className="font-semibold text-gray-900">Register Driver</h3>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={driverForm.full_name}
                      onChange={(e) => setDriverForm((p) => ({ ...p, full_name: e.target.value }))}
                      placeholder="Full Name *"
                      className="px-3 py-2 border rounded text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={driverForm.license_number}
                      onChange={(e) =>
                        setDriverForm((p) => ({ ...p, license_number: e.target.value }))
                      }
                      placeholder="License # *"
                      className="px-3 py-2 border rounded text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={driverForm.phone}
                      onChange={(e) => setDriverForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="Phone *"
                      className="px-3 py-2 border rounded text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
                  >
                    + Register Driver
                  </button>
                </form>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <h4 className="font-semibold text-gray-900 mb-2">Vehicles ({vehicles.length})</h4>
                <ul className="divide-y text-sm">
                  {vehicles.map((v) => (
                    <li key={v.id} className="py-2 flex justify-between">
                      <span className="font-mono font-semibold">{v.registration_number}</span>
                      <span className="text-gray-600">
                        {v.vehicle_type} · {v.ownership_type}
                      </span>
                    </li>
                  ))}
                  {vehicles.length === 0 && <li className="py-4 text-gray-500">No vehicles yet.</li>}
                </ul>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <h4 className="font-semibold text-gray-900 mb-2">
                  Drivers ({drivers.length}) · Trips ({trips.length})
                </h4>
                <ul className="divide-y text-sm">
                  {drivers.map((d) => (
                    <li key={d.id} className="py-2 flex justify-between">
                      <span className="font-medium">{d.full_name}</span>
                      <span className="text-gray-600">
                        {d.license_number} · {d.phone}
                      </span>
                    </li>
                  ))}
                  {drivers.length === 0 && <li className="py-4 text-gray-500">No drivers yet.</li>}
                </ul>
              </div>
            </div>

            <FleetTransportHub
              mills={mills}
              vehicles={vehicles}
              drivers={drivers}
              currentUserId={user?.id}
              onNotify={(msg, type) => addToast(msg, type)}
              onRefresh={() => void loadAll()}
            />
          </div>
        )}

        {tab === 'purchases' && (
          <ProcurementEnterpriseHub
            mills={mills}
            farmers={farmers}
            varieties={varieties}
            purchases={purchases}
            currentUserId={user?.id}
            onNotify={(msg, type) => addToast(msg, type)}
            onRefresh={() => void loadAll()}
          />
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
