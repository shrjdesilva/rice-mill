import { useCallback, useEffect, useState } from 'react';
import { M15FleetAPI } from '../services/endpoints';

interface Props {
  mills: Array<{ id: string; name: string }>;
  vehicles: Array<{ id: string; registration_number: string; ownership_type: string; status: string; capacity_kg?: string | null }>;
  drivers: Array<{ id: string; full_name: string; license_number: string }>;
  currentUserId?: string;
  onNotify: (msg: string, type: 'success' | 'error') => void;
  onRefresh: () => void;
}

export function FleetTransportHub({
  mills,
  vehicles,
  drivers,
  currentUserId,
  onNotify,
  onRefresh,
}: Props) {
  const [tab, setTab] = useState<
    'requests_dispatch' | 'fuel' | 'maintenance' | 'contractors' | 'costs'
  >('requests_dispatch');
  const [dash, setDash] = useState<any>(null);

  const [todayDefault] = useState(() => new Date().toISOString().slice(0, 10));

  const [reqForm, setReqForm] = useState({
    mill_id: mills[0]?.id || '',
    source_module: 'M13',
    source_transaction_ref: '',
    transport_type: 'FIELD_COLLECTION',
    ownership_classification: 'COMPANY_OWNED',
    pickup_location: '',
    destination_location: 'Main Mill Receiving',
    material_description: 'Paddy Bags',
    estimated_qty_kg: '5000',
    priority: 'NORMAL',
  });
  const [reqRequiredDate, setReqRequiredDate] = useState(todayDefault);

  const [tripForm, setTripForm] = useState({
    mill_id: mills[0]?.id || '',
    transport_request_id: '',
    trip_type: 'FIELD_COLLECTION',
    source_module: 'M13',
    ownership_classification: 'COMPANY_OWNED',
    vehicle_id: vehicles[0]?.id || '',
    driver_id: drivers[0]?.id || '',
    contractor_id: '',
    origin_location: '',
    destination_location: 'Main Mill',
    trip_date: todayDefault,
    planned_load_kg: '4500',
    driver_advance_lkr: '2500',
  });

  const [fuelForm, setFuelForm] = useState({
    vehicle_id: vehicles[0]?.id || '',
    trip_id: '',
    receipt_number: '',
    fuel_station: '',
    litres: '45',
    price_per_litre_lkr: '330',
    odometer_km: '45200',
  });

  const [maintForm, setMaintForm] = useState({
    vehicle_id: vehicles[0]?.id || '',
    maintenance_type: 'PREVENTIVE',
    issue_description: '',
    service_vendor: '',
    estimated_cost_lkr: '18000',
    next_service_due_km: '',
  });

  const [ctrForm, setCtrForm] = useState({
    contractor_code: '',
    contractor_name: '',
    contact_person: '',
    phone: '',
    rate_model: 'PER_KM',
    rate_amount_lkr: '240',
    effective_from: todayDefault,
  });

  const [expForm, setExpForm] = useState({
    trip_id: '',
    expense_category: 'TOLL',
    amount_lkr: '1200',
    receipt_ref: '',
    description: '',
  });

  const [allocForm, setAllocForm] = useState({
    trip_id: '',
    allocation_target: 'LANDED_PADDY_COST',
    target_reference_id: '',
    allocated_amount_lkr: '0',
    allocation_basis: 'ACTUAL_TRIP_COST',
  });

  const loadDashboard = useCallback(async () => {
    const res = await M15FleetAPI.getDashboard().catch(() => ({ data: null }));
    setDash(res.data);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M15FleetAPI.createRequest({
        mill_id: reqForm.mill_id || mills[0]?.id,
        source_module: reqForm.source_module,
        source_transaction_ref: reqForm.source_transaction_ref || undefined,
        transport_type: reqForm.transport_type,
        ownership_classification: reqForm.ownership_classification,
        pickup_location: reqForm.pickup_location,
        destination_location: reqForm.destination_location,
        material_description: reqForm.material_description,
        estimated_qty_kg: Number(reqForm.estimated_qty_kg),
        required_at: `${reqRequiredDate}T08:00:00Z`,
        priority: reqForm.priority,
      });
      onNotify('Transport request created.', 'success');
      setReqForm((prev) => ({ ...prev, pickup_location: '', source_transaction_ref: '' }));
      await loadDashboard();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Failed to create transport request', 'error');
    }
  };

  const handleDispatchTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M15FleetAPI.dispatchTrip({
        mill_id: tripForm.mill_id || mills[0]?.id,
        transport_request_id: tripForm.transport_request_id || undefined,
        trip_type: tripForm.trip_type,
        source_module: tripForm.source_module,
        ownership_classification: tripForm.ownership_classification,
        vehicle_id: tripForm.vehicle_id || vehicles[0]?.id,
        driver_id: tripForm.driver_id || drivers[0]?.id,
        contractor_id: tripForm.contractor_id || undefined,
        origin_location: tripForm.origin_location,
        destination_location: tripForm.destination_location,
        trip_date: tripForm.trip_date,
        planned_load_kg: Number(tripForm.planned_load_kg || 0),
        driver_advance_lkr: Number(tripForm.driver_advance_lkr || 0),
      });
      onNotify('Trip dispatched with vehicle compliance & driver overlap checks passed.', 'success');
      await loadDashboard();
      onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Trip dispatch blocked', 'error');
    }
  };

  const handleCloseTrip = async (trip: any) => {
    const endOdoStr = window.prompt(
      `Enter closing odometer (km) for ${trip.trip_number} (start: ${trip.start_odometer_km || 0}):`,
      String(Number(trip.start_odometer_km || 0) + 40),
    );
    if (!endOdoStr) return;
    try {
      await M15FleetAPI.closeTrip(trip.id, { end_odometer_km: Number(endOdoStr) });
      onNotify(`Trip ${trip.trip_number} closed.`, 'success');
      await loadDashboard();
      onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Failed to close trip', 'error');
    }
  };

  const handleRecordFuel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M15FleetAPI.recordFuel({
        vehicle_id: fuelForm.vehicle_id || vehicles[0]?.id,
        trip_id: fuelForm.trip_id || undefined,
        receipt_number: fuelForm.receipt_number,
        fuel_station: fuelForm.fuel_station || undefined,
        litres: Number(fuelForm.litres),
        price_per_litre_lkr: Number(fuelForm.price_per_litre_lkr),
        odometer_km: Number(fuelForm.odometer_km),
      });
      onNotify('Fuel transaction logged and km/L efficiency computed.', 'success');
      setFuelForm((prev) => ({ ...prev, receipt_number: '' }));
      await loadDashboard();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Failed to record fuel transaction', 'error');
    }
  };

  const handleCreateMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M15FleetAPI.createMaintenance({
        vehicle_id: maintForm.vehicle_id || vehicles[0]?.id,
        maintenance_type: maintForm.maintenance_type,
        issue_description: maintForm.issue_description,
        service_vendor: maintForm.service_vendor || undefined,
        estimated_cost_lkr: Number(maintForm.estimated_cost_lkr || 0),
        next_service_due_km: maintForm.next_service_due_km
          ? Number(maintForm.next_service_due_km)
          : undefined,
      });
      onNotify('Vehicle placed UNDER_MAINTENANCE and dispatch locked.', 'success');
      setMaintForm((prev) => ({ ...prev, issue_description: '' }));
      await loadDashboard();
      onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Failed to create maintenance order', 'error');
    }
  };

  const handleReleaseMaintenance = async (m: any) => {
    const actualStr = window.prompt(
      `Release ${m.maintenance_number} to service? Enter actual cost (LKR):`,
      m.estimated_cost_lkr || '0',
    );
    if (!actualStr) return;
    try {
      await M15FleetAPI.releaseMaintenance(m.id, {
        actual_cost_lkr: Number(actualStr),
        release_notes: 'Verified roadworthy and returned to service',
      });
      onNotify(`Maintenance ${m.maintenance_number} released and vehicle marked AVAILABLE.`, 'success');
      await loadDashboard();
      onRefresh();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Release blocked (SoD or permissions)', 'error');
    }
  };

  const handleCreateContractor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await M15FleetAPI.createContractor({
        contractor_code: ctrForm.contractor_code,
        contractor_name: ctrForm.contractor_name,
        contact_person: ctrForm.contact_person || undefined,
        phone: ctrForm.phone || undefined,
        rate_model: ctrForm.rate_model,
        rate_amount_lkr: Number(ctrForm.rate_amount_lkr),
        effective_from: ctrForm.effective_from,
      });
      onNotify('Hired transport contractor and effective rate card saved.', 'success');
      setCtrForm((prev) => ({ ...prev, contractor_code: '', contractor_name: '' }));
      await loadDashboard();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Failed to save contractor', 'error');
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.trip_id) return;
    try {
      await M15FleetAPI.addTripExpense(expForm.trip_id, {
        expense_category: expForm.expense_category,
        amount_lkr: Number(expForm.amount_lkr),
        receipt_ref: expForm.receipt_ref || undefined,
        description: expForm.description || undefined,
      });
      onNotify('Trip expense added.', 'success');
      await loadDashboard();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Failed to add trip expense', 'error');
    }
  };

  const handleAllocateCost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocForm.trip_id) return;
    try {
      await M15FleetAPI.allocateTripCost(allocForm.trip_id, {
        allocation_target: allocForm.allocation_target,
        target_reference_id: allocForm.target_reference_id || undefined,
        allocated_amount_lkr: Number(allocForm.allocated_amount_lkr),
        allocation_basis: allocForm.allocation_basis,
      });
      onNotify('Transport cost allocated to target module.', 'success');
      await loadDashboard();
    } catch (err: any) {
      onNotify(err?.response?.data?.message || 'Cost allocation failed', 'error');
    }
  };

  const k = dash?.kpis ?? {};
  const trips = dash?.trips ?? [];
  const requests = dash?.requests ?? [];
  const contractors = dash?.contractors ?? [];
  const fuelLogs = dash?.fuel_logs ?? [];
  const maintOrders = dash?.maintenance_orders ?? [];
  const performance = dash?.vehicle_performance ?? [];

  return (
    <div className="space-y-6 mt-6">
      <div className="bg-white rounded-xl border border-stone-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-stone-900">
              M15 – Transport &amp; Fleet Operations Control
            </h3>
            <p className="text-xs text-stone-500">
              Dispatch compliance guards, ownership-isolated collection/delivery, fuel km/L tracking,
              maintenance SoD release, and trip cost allocation.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              ['requests_dispatch', 'Requests & Dispatch'],
              ['fuel', 'Fuel & Efficiency'],
              ['maintenance', 'Maintenance & SoD'],
              ['contractors', 'Hired Contractors'],
              ['costs', 'Expenses & Profitability'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  tab === id
                    ? 'bg-emerald-700 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-stone-50 border border-stone-200">
            <div className="text-xs text-stone-500">Active / Total Fleet</div>
            <div className="text-lg font-bold text-stone-900">
              {k.active_trips ?? 0} trips / {k.total_vehicles ?? vehicles.length} veh
            </div>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
            <div className="text-xs text-amber-700">Dispatch Blocked Vehicles</div>
            <div className="text-lg font-bold text-amber-900">
              {k.compliance_blocked_vehicles ?? 0}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
            <div className="text-xs text-emerald-700">Avg Fuel Efficiency</div>
            <div className="text-lg font-bold text-emerald-900">
              {k.avg_fuel_efficiency_km_per_l ?? 0} km/L
            </div>
          </div>
          <div className="p-3 rounded-lg bg-stone-50 border border-stone-200">
            <div className="text-xs text-stone-500">Open Maintenance</div>
            <div className="text-lg font-bold text-stone-900">
              {k.open_maintenance_orders ?? 0}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-stone-50 border border-stone-200">
            <div className="text-xs text-stone-500">Fleet Trip Cost</div>
            <div className="text-lg font-bold text-stone-900">
              LKR {Number(k.total_fleet_trip_cost_lkr ?? 0).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {tab === 'requests_dispatch' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateRequest} className="bg-white rounded-xl border p-5 space-y-3">
            <h4 className="font-semibold text-stone-800">
              15.04 Multi-Module Transport Request
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={reqForm.source_module}
                onChange={(e) => setReqForm({ ...reqForm, source_module: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                <option value="M13">M13 – Paddy Procurement</option>
                <option value="M18">M18 – Paddy Warehouse</option>
                <option value="M20">M20 – Milling Production</option>
                <option value="M24">M24 – Packaging</option>
                <option value="M33">M33 – Rice Distribution</option>
                <option value="M17">M17 – Supplier Procurement</option>
                <option value="MANAGEMENT">Management Request</option>
              </select>
              <select
                value={reqForm.ownership_classification}
                onChange={(e) =>
                  setReqForm({ ...reqForm, ownership_classification: e.target.value })
                }
                className="border rounded px-2.5 py-2 text-sm"
              >
                <option value="COMPANY_OWNED">COMPANY_OWNED Stock</option>
                <option value="CUSTOMER_OWNED">CUSTOMER_OWNED Milling</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Pickup Location"
                value={reqForm.pickup_location}
                onChange={(e) => setReqForm({ ...reqForm, pickup_location: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                required
                placeholder="Destination"
                value={reqForm.destination_location}
                onChange={(e) => setReqForm({ ...reqForm, destination_location: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                placeholder="Est. kg"
                value={reqForm.estimated_qty_kg}
                onChange={(e) => setReqForm({ ...reqForm, estimated_qty_kg: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                type="date"
                value={reqRequiredDate}
                onChange={(e) => setReqRequiredDate(e.target.value)}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <select
                value={reqForm.priority}
                onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
            >
              Submit Transport Request
            </button>

            <div className="pt-3 border-t">
              <div className="text-xs font-semibold text-stone-600 mb-2">
                Recent Requests ({requests.length})
              </div>
              <ul className="divide-y text-xs max-h-48 overflow-y-auto">
                {requests.map((r: any) => (
                  <li key={r.id} className="py-1.5 flex justify-between gap-2">
                    <span>
                      <strong>{r.request_number}</strong> ({r.source_module} ·{' '}
                      {r.ownership_classification}) {r.pickup_location} → {r.destination_location}
                    </span>
                    <span className="font-medium text-emerald-700">{r.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          </form>

          <form onSubmit={handleDispatchTrip} className="bg-white rounded-xl border p-5 space-y-3">
            <h4 className="font-semibold text-stone-800">15.08 Compliant Trip Dispatch</h4>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={tripForm.vehicle_id}
                onChange={(e) => setTripForm({ ...tripForm, vehicle_id: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registration_number} ({v.status} · {v.capacity_kg || '?'} kg)
                  </option>
                ))}
              </select>
              <select
                value={tripForm.driver_id}
                onChange={(e) => setTripForm({ ...tripForm, driver_id: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.full_name} ({d.license_number})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={tripForm.ownership_classification}
                onChange={(e) =>
                  setTripForm({ ...tripForm, ownership_classification: e.target.value })
                }
                className="border rounded px-2.5 py-2 text-sm"
              >
                <option value="COMPANY_OWNED">COMPANY_OWNED</option>
                <option value="CUSTOMER_OWNED">CUSTOMER_OWNED (Isolated)</option>
              </select>
              <select
                value={tripForm.contractor_id}
                onChange={(e) => setTripForm({ ...tripForm, contractor_id: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                <option value="">Company Vehicle / No Contractor</option>
                {contractors.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.contractor_name} ({c.rate_model} LKR {c.rate_amount_lkr})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Origin Location"
                value={tripForm.origin_location}
                onChange={(e) => setTripForm({ ...tripForm, origin_location: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                required
                placeholder="Destination"
                value={tripForm.destination_location}
                onChange={(e) => setTripForm({ ...tripForm, destination_location: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="date"
                value={tripForm.trip_date}
                onChange={(e) => setTripForm({ ...tripForm, trip_date: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Planned Load kg"
                value={tripForm.planned_load_kg}
                onChange={(e) => setTripForm({ ...tripForm, planned_load_kg: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Driver Advance LKR"
                value={tripForm.driver_advance_lkr}
                onChange={(e) => setTripForm({ ...tripForm, driver_advance_lkr: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
            >
              Dispatch Trip
            </button>

            <div className="pt-3 border-t">
              <div className="text-xs font-semibold text-stone-600 mb-2">
                Active &amp; Completed Trips ({trips.length})
              </div>
              <ul className="divide-y text-xs max-h-48 overflow-y-auto">
                {trips.map((t: any) => (
                  <li key={t.id} className="py-1.5 flex items-center justify-between gap-2">
                    <span>
                      <strong>{t.trip_number}</strong> [{t.ownership_classification}]{' '}
                      {t.origin_location} → {t.destination_location} ({t.status} · LKR{' '}
                      {t.total_trip_cost_lkr})
                    </span>
                    {t.status !== 'COMPLETED' && (
                      <button
                        type="button"
                        onClick={() => void handleCloseTrip(t)}
                        className="px-2 py-1 rounded bg-stone-800 text-white text-[11px]"
                      >
                        Close Trip
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </form>
        </div>
      )}

      {tab === 'fuel' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleRecordFuel} className="bg-white rounded-xl border p-5 space-y-3">
            <h4 className="font-semibold text-stone-800">15.10 Fuel Issue &amp; km/L Tracking</h4>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={fuelForm.vehicle_id}
                onChange={(e) => setFuelForm({ ...fuelForm, vehicle_id: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registration_number}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Fuel Receipt No (unique)"
                value={fuelForm.receipt_number}
                onChange={(e) => setFuelForm({ ...fuelForm, receipt_number: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="0.01"
                placeholder="Litres"
                value={fuelForm.litres}
                onChange={(e) => setFuelForm({ ...fuelForm, litres: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                type="number"
                step="0.01"
                placeholder="LKR / Litre"
                value={fuelForm.price_per_litre_lkr}
                onChange={(e) =>
                  setFuelForm({ ...fuelForm, price_per_litre_lkr: e.target.value })
                }
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Odometer (km)"
                value={fuelForm.odometer_km}
                onChange={(e) => setFuelForm({ ...fuelForm, odometer_km: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium"
            >
              Record Fuel Log
            </button>
          </form>

          <div className="bg-white rounded-xl border p-5">
            <h4 className="font-semibold text-stone-800 mb-3">
              Recent Fuel Logs ({fuelLogs.length})
            </h4>
            <ul className="divide-y text-xs max-h-60 overflow-y-auto">
              {fuelLogs.map((f: any) => (
                <li key={f.id} className="py-2 flex justify-between">
                  <span>
                    <strong>{f.receipt_number}</strong> · {f.litres}L @ LKR{' '}
                    {f.price_per_litre_lkr} (Odo: {f.odometer_km} km)
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {f.fuel_efficiency_km_per_l ? `${f.fuel_efficiency_km_per_l} km/L` : 'Baseline'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'maintenance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreateMaintenance}
            className="bg-white rounded-xl border p-5 space-y-3"
          >
            <h4 className="font-semibold text-stone-800">15.11 Vehicle Maintenance Lock</h4>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={maintForm.vehicle_id}
                onChange={(e) => setMaintForm({ ...maintForm, vehicle_id: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registration_number} ({v.status})
                  </option>
                ))}
              </select>
              <select
                value={maintForm.maintenance_type}
                onChange={(e) => setMaintForm({ ...maintForm, maintenance_type: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                <option value="PREVENTIVE">PREVENTIVE Service</option>
                <option value="CORRECTIVE">CORRECTIVE Repair</option>
              </select>
            </div>
            <input
              required
              placeholder="Issue / Service Description"
              value={maintForm.issue_description}
              onChange={(e) => setMaintForm({ ...maintForm, issue_description: e.target.value })}
              className="w-full border rounded px-2.5 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Service Vendor / Garage"
                value={maintForm.service_vendor}
                onChange={(e) => setMaintForm({ ...maintForm, service_vendor: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Estimated Cost LKR"
                value={maintForm.estimated_cost_lkr}
                onChange={(e) =>
                  setMaintForm({ ...maintForm, estimated_cost_lkr: e.target.value })
                }
                className="border rounded px-2.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium"
            >
              Place Under Maintenance
            </button>
          </form>

          <div className="bg-white rounded-xl border p-5">
            <h4 className="font-semibold text-stone-800 mb-3">
              Maintenance Orders &amp; SoD Release ({maintOrders.length})
            </h4>
            <ul className="divide-y text-xs max-h-64 overflow-y-auto">
              {maintOrders.map((m: any) => (
                <li key={m.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">
                      {m.maintenance_number} ({m.maintenance_type}) · {m.status}
                    </div>
                    <div className="text-stone-500">{m.issue_description}</div>
                  </div>
                  {m.status !== 'COMPLETED' && (
                    <button
                      type="button"
                      disabled={Boolean(currentUserId && m.reported_by === currentUserId)}
                      onClick={() => void handleReleaseMaintenance(m)}
                      className="px-2.5 py-1 rounded bg-emerald-700 text-white disabled:opacity-40"
                    >
                      {currentUserId && m.reported_by === currentUserId
                        ? 'SoD Blocked'
                        : 'Authorize Release'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'contractors' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreateContractor}
            className="bg-white rounded-xl border p-5 space-y-3"
          >
            <h4 className="font-semibold text-stone-800">
              15.13 Hired Contractors &amp; Rate Cards
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Contractor Code (e.g. CTR-01)"
                value={ctrForm.contractor_code}
                onChange={(e) => setCtrForm({ ...ctrForm, contractor_code: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                required
                placeholder="Contractor / Transport Name"
                value={ctrForm.contractor_name}
                onChange={(e) => setCtrForm({ ...ctrForm, contractor_name: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={ctrForm.rate_model}
                onChange={(e) => setCtrForm({ ...ctrForm, rate_model: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              >
                <option value="PER_KM">PER_KM</option>
                <option value="PER_KG">PER_KG</option>
                <option value="PER_TRIP">PER_TRIP</option>
                <option value="PER_STOP">PER_STOP</option>
                <option value="FIXED_CONTRACT">FIXED_CONTRACT</option>
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="Rate LKR"
                value={ctrForm.rate_amount_lkr}
                onChange={(e) => setCtrForm({ ...ctrForm, rate_amount_lkr: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
              <input
                type="date"
                value={ctrForm.effective_from}
                onChange={(e) => setCtrForm({ ...ctrForm, effective_from: e.target.value })}
                className="border rounded px-2.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium"
            >
              Register Contractor Rate Card
            </button>
          </form>

          <div className="bg-white rounded-xl border p-5">
            <h4 className="font-semibold text-stone-800 mb-3">
              Active Contractors ({contractors.length})
            </h4>
            <ul className="divide-y text-xs">
              {contractors.map((c: any) => (
                <li key={c.id} className="py-2 flex justify-between">
                  <span>
                    <strong>{c.contractor_code}</strong> · {c.contractor_name}
                  </span>
                  <span>
                    {c.rate_model} @ LKR {c.rate_amount_lkr} (from {c.effective_from})
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'costs' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleAddExpense} className="bg-white rounded-xl border p-5 space-y-3">
              <h4 className="font-semibold text-stone-800">15.12 Trip Expense Entry</h4>
              <select
                required
                value={expForm.trip_id}
                onChange={(e) => setExpForm({ ...expForm, trip_id: e.target.value })}
                className="w-full border rounded px-2.5 py-2 text-sm"
              >
                <option value="">Select Trip...</option>
                {trips.map((t: any) => (
                  <option key={t.id} value={t.id}>
                    {t.trip_number} ({t.origin_location} → {t.destination_location})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={expForm.expense_category}
                  onChange={(e) => setExpForm({ ...expForm, expense_category: e.target.value })}
                  className="border rounded px-2.5 py-2 text-sm"
                >
                  <option value="TOLL">TOLL</option>
                  <option value="LOADING_UNLOADING">LOADING_UNLOADING</option>
                  <option value="HIRED_CHARGE">HIRED_CHARGE</option>
                  <option value="DRIVER_ALLOWANCE">DRIVER_ALLOWANCE</option>
                  <option value="REPAIR">REPAIR</option>
                  <option value="OTHER">OTHER</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Amount LKR"
                  value={expForm.amount_lkr}
                  onChange={(e) => setExpForm({ ...expForm, amount_lkr: e.target.value })}
                  className="border rounded px-2.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium"
              >
                Add Trip Expense
              </button>
            </form>

            <form onSubmit={handleAllocateCost} className="bg-white rounded-xl border p-5 space-y-3">
              <h4 className="font-semibold text-stone-800">
                15.15 Transport Cost Allocation (M13/M18/M33)
              </h4>
              <select
                required
                value={allocForm.trip_id}
                onChange={(e) => setAllocForm({ ...allocForm, trip_id: e.target.value })}
                className="w-full border rounded px-2.5 py-2 text-sm"
              >
                <option value="">Select Trip...</option>
                {trips.map((t: any) => (
                  <option key={t.id} value={t.id}>
                    {t.trip_number} [{t.ownership_classification}] (LKR {t.total_trip_cost_lkr})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={allocForm.allocation_target}
                  onChange={(e) =>
                    setAllocForm({ ...allocForm, allocation_target: e.target.value })
                  }
                  className="border rounded px-2.5 py-2 text-sm"
                >
                  <option value="LANDED_PADDY_COST">LANDED_PADDY_COST (Company M13/M18)</option>
                  <option value="CUSTOMER_SERVICE_COST">
                    CUSTOMER_SERVICE_COST (Customer Milling)
                  </option>
                  <option value="INVENTORY_TRANSFER">INVENTORY_TRANSFER (M18)</option>
                  <option value="DISTRIBUTION_EXPENSE">DISTRIBUTION_EXPENSE (M33)</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Allocated Amount LKR"
                  value={allocForm.allocated_amount_lkr}
                  onChange={(e) =>
                    setAllocForm({ ...allocForm, allocated_amount_lkr: e.target.value })
                  }
                  className="border rounded px-2.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium"
              >
                Allocate Trip Cost
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h4 className="font-semibold text-stone-800 mb-3">
              15.16 Vehicle Utilization &amp; Cost-per-km Performance
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-left text-stone-500">
                    <th className="py-2">Vehicle</th>
                    <th>Ownership</th>
                    <th>Status</th>
                    <th>Trips</th>
                    <th>Distance (km)</th>
                    <th>Total Cost (LKR)</th>
                    <th>Cost / km</th>
                    <th>Fuel (km/L)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {performance.map((p: any) => (
                    <tr key={p.vehicle_id}>
                      <td className="py-2 font-medium">{p.registration_number}</td>
                      <td>{p.ownership_type}</td>
                      <td>{p.status}</td>
                      <td>{p.trip_count}</td>
                      <td>{p.total_distance_km}</td>
                      <td>{Number(p.total_cost_lkr).toLocaleString()}</td>
                      <td>{p.cost_per_km_lkr}</td>
                      <td>{p.avg_fuel_efficiency_km_per_l}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
