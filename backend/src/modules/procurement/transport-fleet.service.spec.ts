import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { TransportFleetService } from './transport-fleet.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => (Array.isArray(x) ? x : { id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
  };
}

function buildFleetService() {
  const vehicleRepo = makeRepo();
  const driverRepo = makeRepo();
  const tripRepo = makeRepo();
  const contractorRepo = makeRepo();
  const requestRepo = makeRepo();
  const stopRepo = makeRepo();
  const fuelRepo = makeRepo();
  const maintRepo = makeRepo();
  const expenseRepo = makeRepo();
  const allocRepo = makeRepo();
  const audit = { recordSecurityEvent: vi.fn(async () => ({})) };

  const service = new TransportFleetService(
    vehicleRepo as any,
    driverRepo as any,
    tripRepo as any,
    contractorRepo as any,
    requestRepo as any,
    stopRepo as any,
    fuelRepo as any,
    maintRepo as any,
    expenseRepo as any,
    allocRepo as any,
    audit as any,
  );

  return {
    service,
    vehicleRepo,
    driverRepo,
    tripRepo,
    contractorRepo,
    requestRepo,
    stopRepo,
    fuelRepo,
    maintRepo,
    expenseRepo,
    allocRepo,
    audit,
  };
}

const baseDispatchDto = {
  mill_id: 'mill-1',
  trip_type: 'FIELD_COLLECTION',
  source_module: 'M13',
  ownership_classification: 'COMPANY_OWNED',
  vehicle_id: 'veh-1',
  driver_id: 'drv-1',
  origin_location: 'Polonnaruwa Field',
  destination_location: 'Main Mill',
  trip_date: '2026-12-16',
  planned_load_kg: 5000,
};

describe('TransportFleetService (M15 Transport & Fleet Management)', () => {
  it('blocks dispatch when vehicle has expired insurance or open maintenance', async () => {
    const { service, vehicleRepo, driverRepo } = buildFleetService();
    vehicleRepo.findOne.mockResolvedValueOnce({
      id: 'veh-1',
      registration_number: 'WP-LH-4510',
      status: 'AVAILABLE',
      capacity_kg: '10000.00',
      current_odometer_km: '45000.00',
      insurance_expiry: '2020-01-01',
    });
    driverRepo.findOne.mockResolvedValueOnce({
      id: 'drv-1',
      full_name: 'Kamal Perera',
      status: 'active',
      availability_status: 'AVAILABLE',
      licence_expiry: '2028-12-31',
    });

    await expect(service.dispatchTrip('comp-1', 'user-1', baseDispatchDto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('blocks dispatch when planned load exceeds vehicle permitted capacity', async () => {
    const { service, vehicleRepo, driverRepo } = buildFleetService();
    vehicleRepo.findOne.mockResolvedValueOnce({
      id: 'veh-1',
      registration_number: 'WP-LH-4510',
      status: 'AVAILABLE',
      capacity_kg: '3500.00',
      current_odometer_km: '1000.00',
    });
    driverRepo.findOne.mockResolvedValueOnce({
      id: 'drv-1',
      full_name: 'Kamal Perera',
      status: 'active',
      availability_status: 'AVAILABLE',
    });

    await expect(service.dispatchTrip('comp-1', 'user-1', baseDispatchDto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('blocks driver assignment when an overlapping active trip exists on the same date', async () => {
    const { service, vehicleRepo, driverRepo, tripRepo } = buildFleetService();
    vehicleRepo.findOne.mockResolvedValueOnce({
      id: 'veh-1',
      registration_number: 'WP-LH-4510',
      status: 'AVAILABLE',
      capacity_kg: '8000.00',
      current_odometer_km: '1000.00',
    });
    driverRepo.findOne.mockResolvedValueOnce({
      id: 'drv-1',
      full_name: 'Kamal Perera',
      status: 'active',
      availability_status: 'AVAILABLE',
      licence_expiry: '2028-12-31',
    });
    tripRepo.find.mockResolvedValueOnce([
      { id: 'trip-existing', trip_number: 'TRP-20261216-101', trip_date: '2026-12-16', status: 'DISPATCHED' },
    ]);

    await expect(service.dispatchTrip('comp-1', 'user-1', baseDispatchDto)).rejects.toThrow(
      ConflictException,
    );
  });

  it('preserves CUSTOMER_OWNED ownership isolation on stops and cost allocation', async () => {
    const { service, vehicleRepo, driverRepo, tripRepo } = buildFleetService();
    vehicleRepo.findOne.mockResolvedValueOnce({
      id: 'veh-1',
      registration_number: 'WP-LH-4510',
      status: 'AVAILABLE',
      capacity_kg: '8000.00',
      current_odometer_km: '1000.00',
    });
    driverRepo.findOne.mockResolvedValueOnce({
      id: 'drv-1',
      full_name: 'Kamal Perera',
      status: 'active',
      availability_status: 'AVAILABLE',
    });

    await expect(
      service.dispatchTrip('comp-1', 'user-1', {
        ...baseDispatchDto,
        ownership_classification: 'CUSTOMER_OWNED',
        stops: [
          {
            stop_sequence: 1,
            stop_type: 'FIELD_PICKUP',
            location_name: 'Customer Farm',
            ownership_classification: 'COMPANY_OWNED',
            planned_qty_kg: 1200,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    tripRepo.findOne.mockResolvedValueOnce({
      id: 'trip-cust',
      trip_number: 'TRP-CUST-1',
      ownership_classification: 'CUSTOMER_OWNED',
    });
    await expect(
      service.allocateTripCost('comp-1', 'user-1', 'trip-cust', {
        allocation_target: 'LANDED_PADDY_COST',
        allocated_amount_lkr: 4500,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('snapshots hired contractor PER_KM rate onto trip and calculates final cost on close', async () => {
    const { service, vehicleRepo, driverRepo, contractorRepo, tripRepo } = buildFleetService();
    vehicleRepo.findOne.mockResolvedValue({
      id: 'veh-hired',
      registration_number: 'NW-KL-9001',
      ownership_type: 'HIRED',
      status: 'AVAILABLE',
      capacity_kg: '12000.00',
      current_odometer_km: '20000.00',
    });
    driverRepo.findOne.mockResolvedValue({
      id: 'drv-hired',
      full_name: 'Nimal Silva',
      status: 'active',
      availability_status: 'AVAILABLE',
    });
    contractorRepo.findOne.mockResolvedValueOnce({
      id: 'ctr-1',
      contractor_name: 'Lanka Hauliers',
      rate_model: 'PER_KM',
      rate_amount_lkr: '250.00',
      effective_from: '2026-01-01',
      effective_to: null,
      status: 'ACTIVE',
    });

    const dispatched = await service.dispatchTrip('comp-1', 'user-1', {
      ...baseDispatchDto,
      vehicle_id: 'veh-hired',
      driver_id: 'drv-hired',
      contractor_id: 'ctr-1',
      driver_advance_lkr: 1000,
    });
    expect(dispatched.applied_rate_model).toBe('PER_KM');
    expect(dispatched.applied_rate_lkr).toBe('250.00');

    tripRepo.findOne.mockResolvedValueOnce({
      ...dispatched,
      id: 'trip-hired',
      status: 'DISPATCHED',
    });
    const closed = await service.closeTrip('comp-1', 'user-2', 'trip-hired', {
      end_odometer_km: 20120,
      actual_load_kg: 4800,
    });
    // 120 km * 250 = 30000 + 1000 advance = 31000.00
    expect(closed.distance_km).toBe('120.00');
    expect(closed.total_trip_cost_lkr).toBe('31000.00');
  });

  it('blocks duplicate fuel receipts and odometer rollback, and computes km/L efficiency', async () => {
    const { service, vehicleRepo, fuelRepo } = buildFleetService();
    fuelRepo.findOne.mockResolvedValueOnce({ id: 'fuel-dup' });
    await expect(
      service.recordFuelTransaction('comp-1', 'user-1', {
        vehicle_id: 'veh-1',
        receipt_number: 'RCP-001',
        litres: 50,
        price_per_litre_lkr: 340,
        odometer_km: 15000,
      }),
    ).rejects.toThrow(ConflictException);

    vehicleRepo.findOne.mockResolvedValueOnce({
      id: 'veh-1',
      current_odometer_km: '15000.00',
      fuel_type: 'DIESEL',
    });
    await expect(
      service.recordFuelTransaction('comp-1', 'user-1', {
        vehicle_id: 'veh-1',
        receipt_number: 'RCP-002',
        litres: 40,
        price_per_litre_lkr: 340,
        odometer_km: 14900,
      }),
    ).rejects.toThrow(BadRequestException);

    vehicleRepo.findOne.mockResolvedValueOnce({
      id: 'veh-1',
      current_odometer_km: '15000.00',
      fuel_type: 'DIESEL',
    });
    const saved = await service.recordFuelTransaction('comp-1', 'user-1', {
      vehicle_id: 'veh-1',
      receipt_number: 'RCP-003',
      litres: 40,
      price_per_litre_lkr: 340,
      odometer_km: 15240,
    });
    expect(saved.distance_km).toBe('240.00');
    expect(saved.fuel_efficiency_km_per_l).toBe('6.00');
    expect(saved.total_cost_lkr).toBe('13600.00');
  });

  it('enforces Segregation of Duties on maintenance release and restores vehicle availability', async () => {
    const { service, maintRepo, vehicleRepo } = buildFleetService();
    maintRepo.findOne.mockResolvedValueOnce({
      id: 'mnt-1',
      vehicle_id: 'veh-1',
      maintenance_number: 'MNT-20261216-101',
      reported_by: 'tech-user',
      status: 'IN_PROGRESS',
    });

    await expect(
      service.releaseVehicleFromMaintenance('comp-1', 'tech-user', 'mnt-1', {
        actual_cost_lkr: 12500,
      }),
    ).rejects.toThrow(ForbiddenException);

    maintRepo.findOne
      .mockResolvedValueOnce({
        id: 'mnt-1',
        vehicle_id: 'veh-1',
        maintenance_number: 'MNT-20261216-101',
        reported_by: 'tech-user',
        status: 'IN_PROGRESS',
      })
      .mockResolvedValueOnce(null);
    const vehicle = { id: 'veh-1', status: 'UNDER_MAINTENANCE' };
    vehicleRepo.findOne.mockResolvedValueOnce(vehicle);

    const released = await service.releaseVehicleFromMaintenance('comp-1', 'manager-user', 'mnt-1', {
      actual_cost_lkr: 12500,
      release_notes: 'Brake overhaul verified',
    });
    expect(released.status).toBe('COMPLETED');
    expect(vehicle.status).toBe('AVAILABLE');
  });
});
