import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  DriverEntity,
  TransportTripEntity,
  VehicleEntity,
} from './entities/procurement.entity.js';
import {
  M15CostAllocationEntity,
  M15FuelTransactionEntity,
  M15TransportContractorEntity,
  M15TransportRequestEntity,
  M15TripExpenseEntity,
  M15TripStopEntity,
  M15VehicleMaintenanceEntity,
} from './entities/transport-fleet.entity.js';
import { AuditSecurityService } from '../audit/audit-security.service.js';
import {
  AddM15TripExpenseDto,
  AllocateM15CostDto,
  CloseM15TripDto,
  ConfirmTripStopDto,
  CreateM15ContractorDto,
  CreateM15MaintenanceDto,
  CreateM15TransportRequestDto,
  DispatchM15TripDto,
  RecordM15FuelDto,
  ReleaseM15MaintenanceDto,
  UpdateDriverComplianceDto,
  UpdateVehicleComplianceDto,
} from './dto/transport-fleet.dto.js';

@Injectable()
export class TransportFleetService {
  constructor(
    @InjectRepository(VehicleEntity)
    private readonly vehicleRepo: Repository<VehicleEntity>,
    @InjectRepository(DriverEntity)
    private readonly driverRepo: Repository<DriverEntity>,
    @InjectRepository(TransportTripEntity)
    private readonly tripRepo: Repository<TransportTripEntity>,
    @InjectRepository(M15TransportContractorEntity)
    private readonly contractorRepo: Repository<M15TransportContractorEntity>,
    @InjectRepository(M15TransportRequestEntity)
    private readonly requestRepo: Repository<M15TransportRequestEntity>,
    @InjectRepository(M15TripStopEntity)
    private readonly stopRepo: Repository<M15TripStopEntity>,
    @InjectRepository(M15FuelTransactionEntity)
    private readonly fuelRepo: Repository<M15FuelTransactionEntity>,
    @InjectRepository(M15VehicleMaintenanceEntity)
    private readonly maintRepo: Repository<M15VehicleMaintenanceEntity>,
    @InjectRepository(M15TripExpenseEntity)
    private readonly expenseRepo: Repository<M15TripExpenseEntity>,
    @InjectRepository(M15CostAllocationEntity)
    private readonly allocRepo: Repository<M15CostAllocationEntity>,
    private readonly audit: AuditSecurityService,
  ) {}

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private codePrefix(prefix: string): string {
    const d = this.todayIso().replace(/-/g, '');
    const r = Math.floor(100 + Math.random() * 900);
    return `${prefix}-${d}-${r}`;
  }

  private isExpired(dateStr: string | null | undefined, today: string): boolean {
    if (!dateStr) return false;
    return dateStr < today;
  }

  async getDashboard(companyId: string) {
    const today = this.todayIso();
    const [vehicles, drivers, trips, contractors, requests, fuelLogs, maintOrders, expenses, allocs, stops] =
      await Promise.all([
        this.vehicleRepo.find({ where: { company_id: companyId }, order: { registration_number: 'ASC' } }),
        this.driverRepo.find({ where: { company_id: companyId }, order: { full_name: 'ASC' } }),
        this.tripRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
        this.contractorRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
        this.requestRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
        this.fuelRepo.find({ where: { company_id: companyId }, order: { fueled_at: 'DESC' }, take: 50 }),
        this.maintRepo.find({ where: { company_id: companyId }, order: { started_at: 'DESC' }, take: 50 }),
        this.expenseRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
        this.allocRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
        this.stopRepo.find({ where: { company_id: companyId }, order: { stop_sequence: 'ASC' }, take: 200 }),
      ]);

    const complianceBlockedVehicles = vehicles.filter(
      (v) =>
        ['UNDER_MAINTENANCE', 'SUSPENDED', 'TEMPORARILY_SUSPENDED', 'RETIRED'].includes(
          v.status.toUpperCase(),
        ) ||
        this.isExpired(v.insurance_expiry, today) ||
        this.isExpired(v.revenue_licence_expiry, today) ||
        this.isExpired(v.emission_test_expiry, today),
    );

    const openMaintVehicleIds = new Set(
      maintOrders
        .filter((m) => m.status === 'IN_PROGRESS' || m.status === 'AWAITING_RELEASE')
        .map((m) => m.vehicle_id),
    );

    const effReadings = fuelLogs
      .map((f) => Number(f.fuel_efficiency_km_per_l || 0))
      .filter((n) => n > 0);
    const avgEfficiencyKmPerL = effReadings.length
      ? Number((effReadings.reduce((a, b) => a + b, 0) / effReadings.length).toFixed(2))
      : 0;

    const totalCostLkr = trips.reduce((acc, t) => acc + Number(t.total_trip_cost_lkr || 0), 0);
    const customerOwnedTripsCount = trips.filter(
      (t) => t.ownership_classification === 'CUSTOMER_OWNED',
    ).length;

    const vehiclePerformance = vehicles.map((v) => {
      const vTrips = trips.filter((t) => t.vehicle_id === v.id);
      const vDist = vTrips.reduce((s, t) => s + Number(t.distance_km || 0), 0);
      const vCost = vTrips.reduce((s, t) => s + Number(t.total_trip_cost_lkr || 0), 0);
      const vFuel = fuelLogs.filter((f) => f.vehicle_id === v.id);
      const vEffs = vFuel.map((f) => Number(f.fuel_efficiency_km_per_l || 0)).filter((x) => x > 0);
      const avgEff = vEffs.length ? vEffs.reduce((a, b) => a + b, 0) / vEffs.length : 0;
      return {
        vehicle_id: v.id,
        registration_number: v.registration_number,
        ownership_type: v.ownership_type,
        status: v.status,
        has_open_maintenance: openMaintVehicleIds.has(v.id),
        trip_count: vTrips.length,
        total_distance_km: Number(vDist.toFixed(2)),
        total_cost_lkr: Number(vCost.toFixed(2)),
        cost_per_km_lkr: vDist > 0 ? Number((vCost / vDist).toFixed(2)) : 0,
        avg_fuel_efficiency_km_per_l: Number(avgEff.toFixed(2)),
      };
    });

    return {
      kpis: {
        total_vehicles: vehicles.length,
        compliance_blocked_vehicles: complianceBlockedVehicles.length,
        active_trips: trips.filter((t) => ['DISPATCHED', 'IN_PROGRESS'].includes(t.status)).length,
        completed_trips: trips.filter((t) => t.status === 'COMPLETED').length,
        pending_requests: requests.filter((r) => r.status === 'PENDING').length,
        open_maintenance_orders: maintOrders.filter((m) => m.status !== 'COMPLETED').length,
        customer_owned_trips: customerOwnedTripsCount,
        avg_fuel_efficiency_km_per_l: avgEfficiencyKmPerL,
        total_fleet_trip_cost_lkr: Number(totalCostLkr.toFixed(2)),
      },
      vehicles,
      drivers,
      trips,
      stops,
      contractors,
      requests,
      fuel_logs: fuelLogs,
      maintenance_orders: maintOrders,
      expenses,
      cost_allocations: allocs,
      vehicle_performance: vehiclePerformance,
    };
  }

  async createContractor(companyId: string, userId: string, dto: CreateM15ContractorDto) {
    const existing = await this.contractorRepo.findOne({
      where: { company_id: companyId, contractor_code: dto.contractor_code },
    });
    if (existing) {
      throw new ConflictException(`Contractor code '${dto.contractor_code}' already exists`);
    }
    const entity = this.contractorRepo.create({
      company_id: companyId,
      contractor_code: dto.contractor_code,
      contractor_name: dto.contractor_name,
      contact_person: dto.contact_person ?? null,
      phone: dto.phone ?? null,
      rate_model: dto.rate_model,
      rate_amount_lkr: Number(dto.rate_amount_lkr).toFixed(2),
      effective_from: dto.effective_from,
      effective_to: dto.effective_to ?? null,
      status: 'ACTIVE',
      created_by: userId,
    });
    const saved = await this.contractorRepo.save(entity);
    await this.audit.recordSecurityEvent(companyId, userId, {
      category: 'TRANSPORT_CONTRACTOR',
      module_code: 'M15',
      entity_type: 'm15_transport_contractor',
      entity_id: saved.id,
      summary: `Registered hired transport contractor ${saved.contractor_name} (${saved.rate_model} LKR ${saved.rate_amount_lkr})`,
    });
    return saved;
  }

  async updateVehicleCompliance(
    companyId: string,
    userId: string,
    vehicleId: string,
    dto: UpdateVehicleComplianceDto,
  ) {
    const vehicle = await this.vehicleRepo.findOne({ where: { company_id: companyId, id: vehicleId } });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    if (
      dto.current_odometer_km !== undefined &&
      Number(dto.current_odometer_km) < Number(vehicle.current_odometer_km || 0)
    ) {
      await this.audit.recordSecurityEvent(companyId, userId, {
        category: 'FLEET_INTEGRITY',
        severity: 'HIGH',
        outcome: 'BLOCKED',
        module_code: 'M15',
        entity_type: 'vehicle',
        entity_id: vehicle.id,
        summary: `Blocked vehicle odometer rollback (${dto.current_odometer_km} < ${vehicle.current_odometer_km})`,
        is_suspicious: true,
      });
      throw new BadRequestException(
        `Odometer rollback rejected (${dto.current_odometer_km} km < current ${vehicle.current_odometer_km} km)`,
      );
    }

    if (dto.current_odometer_km !== undefined) {
      vehicle.current_odometer_km = Number(dto.current_odometer_km).toFixed(2);
    }
    if (dto.insurance_expiry !== undefined) vehicle.insurance_expiry = dto.insurance_expiry;
    if (dto.revenue_licence_expiry !== undefined) {
      vehicle.revenue_licence_expiry = dto.revenue_licence_expiry;
    }
    if (dto.emission_test_expiry !== undefined) {
      vehicle.emission_test_expiry = dto.emission_test_expiry;
    }
    if (dto.status !== undefined) vehicle.status = dto.status;
    if (dto.contractor_id !== undefined) vehicle.contractor_id = dto.contractor_id;
    if (dto.fuel_type !== undefined) vehicle.fuel_type = dto.fuel_type;

    return this.vehicleRepo.save(vehicle);
  }

  async updateDriverCompliance(
    companyId: string,
    driverId: string,
    dto: UpdateDriverComplianceDto,
  ) {
    const driver = await this.driverRepo.findOne({ where: { company_id: companyId, id: driverId } });
    if (!driver) throw new NotFoundException('Driver not found');
    if (dto.licence_expiry !== undefined) driver.licence_expiry = dto.licence_expiry;
    if (dto.availability_status !== undefined) driver.availability_status = dto.availability_status;
    if (dto.employment_type !== undefined) driver.employment_type = dto.employment_type;
    return this.driverRepo.save(driver);
  }

  async createTransportRequest(
    companyId: string,
    userId: string,
    dto: CreateM15TransportRequestDto,
  ) {
    const entity = this.requestRepo.create({
      company_id: companyId,
      mill_id: dto.mill_id,
      request_number: this.codePrefix('TRQ'),
      source_module: dto.source_module,
      source_transaction_ref: dto.source_transaction_ref ?? null,
      transport_type: dto.transport_type,
      ownership_classification: dto.ownership_classification,
      pickup_location: dto.pickup_location,
      destination_location: dto.destination_location,
      material_description: dto.material_description ?? 'Paddy',
      estimated_qty_kg: Number(dto.estimated_qty_kg).toFixed(2),
      required_at: new Date(dto.required_at),
      priority: dto.priority ?? 'NORMAL',
      status: 'PENDING',
      notes: dto.notes ?? null,
      requested_by: userId,
    });
    const saved = await this.requestRepo.save(entity);
    await this.audit.recordSecurityEvent(companyId, userId, {
      category: 'TRANSPORT_REQUEST',
      module_code: 'M15',
      entity_type: 'm15_transport_request',
      entity_id: saved.id,
      summary: `Transport request ${saved.request_number} from ${saved.source_module} (${saved.ownership_classification})`,
    });
    return saved;
  }

  async dispatchTrip(companyId: string, userId: string, dto: DispatchM15TripDto) {
    const today = this.todayIso();

    const [vehicle, driver] = await Promise.all([
      this.vehicleRepo.findOne({ where: { company_id: companyId, id: dto.vehicle_id } }),
      this.driverRepo.findOne({ where: { company_id: companyId, id: dto.driver_id } }),
    ]);

    if (!vehicle) throw new NotFoundException('Vehicle not found');
    if (!driver) throw new NotFoundException('Driver not found');

    // Control 1: Vehicle operational status & open maintenance lock
    const blockedStatuses = ['UNDER_MAINTENANCE', 'SUSPENDED', 'TEMPORARILY_SUSPENDED', 'RETIRED'];
    if (blockedStatuses.includes(vehicle.status.toUpperCase())) {
      await this.audit.recordSecurityEvent(companyId, userId, {
        category: 'DISPATCH_BLOCKED',
        severity: 'MEDIUM',
        outcome: 'BLOCKED',
        module_code: 'M15',
        entity_type: 'vehicle',
        entity_id: vehicle.id,
        summary: `Blocked dispatch of vehicle ${vehicle.registration_number}: status=${vehicle.status}`,
      });
      throw new BadRequestException(
        `Vehicle ${vehicle.registration_number} cannot be dispatched (status: ${vehicle.status})`,
      );
    }

    const openMaintenance = await this.maintRepo.findOne({
      where: {
        company_id: companyId,
        vehicle_id: vehicle.id,
        status: In(['IN_PROGRESS', 'AWAITING_RELEASE']),
      },
    });
    if (openMaintenance) {
      throw new BadRequestException(
        `Vehicle ${vehicle.registration_number} has open maintenance ${openMaintenance.maintenance_number} awaiting release`,
      );
    }

    // Control 2: Expired mandatory vehicle documents block dispatch
    if (
      this.isExpired(vehicle.insurance_expiry, today) ||
      this.isExpired(vehicle.revenue_licence_expiry, today) ||
      this.isExpired(vehicle.emission_test_expiry, today)
    ) {
      await this.audit.recordSecurityEvent(companyId, userId, {
        category: 'COMPLIANCE_DISPATCH_BLOCKED',
        severity: 'HIGH',
        outcome: 'BLOCKED',
        module_code: 'M15',
        entity_type: 'vehicle',
        entity_id: vehicle.id,
        summary: `Blocked dispatch of ${vehicle.registration_number}: mandatory document expired`,
      });
      throw new BadRequestException(
        `Vehicle ${vehicle.registration_number} has an expired mandatory document (insurance/revenue licence/emission test)`,
      );
    }

    // Control 3: Vehicle safe capacity check
    if (
      vehicle.capacity_kg != null &&
      dto.planned_load_kg !== undefined &&
      Number(dto.planned_load_kg) > Number(vehicle.capacity_kg)
    ) {
      throw new BadRequestException(
        `Planned load (${dto.planned_load_kg} kg) exceeds vehicle capacity (${vehicle.capacity_kg} kg)`,
      );
    }

    // Control 4: Driver eligibility, licence expiry, and overlapping active trip check
    if (
      ['SUSPENDED', 'ON_LEAVE', 'OFF_DUTY'].includes((driver.availability_status || '').toUpperCase()) ||
      driver.status.toUpperCase() === 'SUSPENDED'
    ) {
      throw new BadRequestException(
        `Driver ${driver.full_name} is not available for dispatch (${driver.availability_status})`,
      );
    }
    if (this.isExpired(driver.licence_expiry, today)) {
      throw new BadRequestException(
        `Driver ${driver.full_name} driving licence expired on ${driver.licence_expiry}`,
      );
    }

    const activeDriverTrips = await this.tripRepo.find({
      where: {
        company_id: companyId,
        driver_id: driver.id,
        status: In(['PLANNED', 'SCHEDULED', 'DISPATCHED', 'IN_PROGRESS']),
      },
    });
    const overlapping = activeDriverTrips.find((t) => {
      if (dto.scheduled_start_at && dto.scheduled_end_at && t.scheduled_start_at && t.scheduled_end_at) {
        const s1 = new Date(dto.scheduled_start_at).getTime();
        const e1 = new Date(dto.scheduled_end_at).getTime();
        const s2 = new Date(t.scheduled_start_at).getTime();
        const e2 = new Date(t.scheduled_end_at).getTime();
        return s1 < e2 && s2 < e1;
      }
      return t.trip_date === dto.trip_date;
    });
    if (overlapping) {
      throw new ConflictException(
        `Driver ${driver.full_name} already has overlapping active trip ${overlapping.trip_number}`,
      );
    }

    // Control 5: Ownership classification preservation (prevent mixing customer-owned paddy into company stops)
    if (dto.ownership_classification === 'CUSTOMER_OWNED' && dto.stops?.length) {
      const mixedStop = dto.stops.find((s) => s.ownership_classification !== 'CUSTOMER_OWNED');
      if (mixedStop) {
        throw new BadRequestException(
          'Customer-owned paddy trips cannot convert stops into COMPANY_OWNED stock',
        );
      }
    }

    // Control 6: Contractor effective rate snapshotting
    let appliedRateModel: string | null = null;
    let appliedRateLkr: string | null = null;
    const effectiveContractorId = dto.contractor_id ?? vehicle.contractor_id ?? null;
    if (effectiveContractorId) {
      const contractor = await this.contractorRepo.findOne({
        where: { company_id: companyId, id: effectiveContractorId },
      });
      if (!contractor || contractor.status !== 'ACTIVE') {
        throw new BadRequestException('Assigned transport contractor is missing or inactive');
      }
      if (
        contractor.effective_from > dto.trip_date ||
        (contractor.effective_to && contractor.effective_to < dto.trip_date)
      ) {
        throw new BadRequestException(
          `Contractor ${contractor.contractor_name} rate card is not effective for trip date ${dto.trip_date}`,
        );
      }
      appliedRateModel = contractor.rate_model;
      appliedRateLkr = contractor.rate_amount_lkr;
    }

    const startOdo =
      dto.start_odometer_km !== undefined
        ? Number(dto.start_odometer_km)
        : Number(vehicle.current_odometer_km || 0);
    if (startOdo < Number(vehicle.current_odometer_km || 0)) {
      throw new BadRequestException(
        `Start odometer (${startOdo} km) cannot be below vehicle odometer (${vehicle.current_odometer_km} km)`,
      );
    }

    const advanceCost = Number(dto.driver_advance_lkr ?? 0);
    const hiredBaseCharge =
      appliedRateModel === 'PER_TRIP' || appliedRateModel === 'FIXED_CONTRACT'
        ? Number(appliedRateLkr ?? 0)
        : 0;
    const totalCost = advanceCost + hiredBaseCharge;

    const trip = this.tripRepo.create({
      company_id: companyId,
      mill_id: dto.mill_id,
      trip_number: this.codePrefix('TRP'),
      trip_type: dto.trip_type,
      source_module: dto.source_module,
      ownership_classification: dto.ownership_classification,
      transport_request_id: dto.transport_request_id ?? null,
      vehicle_id: vehicle.id,
      driver_id: driver.id,
      contractor_id: effectiveContractorId,
      applied_rate_model: appliedRateModel,
      applied_rate_lkr: appliedRateLkr,
      origin_location: dto.origin_location,
      destination_location: dto.destination_location,
      trip_date: dto.trip_date,
      scheduled_start_at: dto.scheduled_start_at ? new Date(dto.scheduled_start_at) : null,
      scheduled_end_at: dto.scheduled_end_at ? new Date(dto.scheduled_end_at) : null,
      planned_load_kg:
        dto.planned_load_kg !== undefined ? Number(dto.planned_load_kg).toFixed(2) : null,
      start_odometer_km: startOdo.toFixed(2),
      fuel_cost_lkr: '0.00',
      driver_advance_lkr: advanceCost.toFixed(2),
      other_expenses_lkr: hiredBaseCharge.toFixed(2),
      total_trip_cost_lkr: totalCost.toFixed(2),
      status: 'DISPATCHED',
      notes: dto.notes ?? null,
      created_by: userId,
    });
    const savedTrip = await this.tripRepo.save(trip);

    if (dto.stops?.length) {
      const stopEntities = dto.stops.map((s) =>
        this.stopRepo.create({
          company_id: companyId,
          trip_id: savedTrip.id,
          stop_sequence: s.stop_sequence,
          stop_type: s.stop_type,
          farmer_id: s.farmer_id ?? null,
          location_name: s.location_name,
          ownership_classification: s.ownership_classification,
          planned_qty_kg: Number(s.planned_qty_kg).toFixed(2),
          status: 'PENDING',
        }),
      );
      await this.stopRepo.save(stopEntities);
    }

    if (dto.transport_request_id) {
      const req = await this.requestRepo.findOne({
        where: { company_id: companyId, id: dto.transport_request_id },
      });
      if (req) {
        req.assigned_trip_id = savedTrip.id;
        req.status = 'ASSIGNED';
        await this.requestRepo.save(req);
      }
    }

    vehicle.status = 'ON_TRIP';
    driver.availability_status = 'ON_DUTY';
    await Promise.all([this.vehicleRepo.save(vehicle), this.driverRepo.save(driver)]);

    await this.audit.recordSecurityEvent(companyId, userId, {
      category: 'TRIP_DISPATCH',
      module_code: 'M15',
      entity_type: 'transport_trip',
      entity_id: savedTrip.id,
      summary: `Dispatched trip ${savedTrip.trip_number} (${savedTrip.ownership_classification}) vehicle ${vehicle.registration_number}`,
    });

    return savedTrip;
  }

  async confirmTripStop(
    companyId: string,
    userId: string,
    stopId: string,
    dto: ConfirmTripStopDto,
  ) {
    const stop = await this.stopRepo.findOne({ where: { company_id: companyId, id: stopId } });
    if (!stop) throw new NotFoundException('Trip stop not found');

    stop.actual_qty_kg = Number(dto.actual_qty_kg).toFixed(2);
    stop.status = 'CONFIRMED';
    stop.confirmed_at = new Date();
    stop.confirmed_by = userId;
    if (dto.notes) stop.notes = dto.notes;
    const saved = await this.stopRepo.save(stop);

    const allStops = await this.stopRepo.find({
      where: { company_id: companyId, trip_id: stop.trip_id },
    });
    const totalConfirmed = allStops
      .filter((s) => s.status === 'CONFIRMED')
      .reduce((acc, s) => acc + Number(s.actual_qty_kg || 0), 0);

    const trip = await this.tripRepo.findOne({ where: { company_id: companyId, id: stop.trip_id } });
    if (trip) {
      trip.actual_load_kg = totalConfirmed.toFixed(2);
      await this.tripRepo.save(trip);
    }
    return saved;
  }

  async recordFuelTransaction(companyId: string, userId: string, dto: RecordM15FuelDto) {
    const existingReceipt = await this.fuelRepo.findOne({
      where: { company_id: companyId, receipt_number: dto.receipt_number },
    });
    if (existingReceipt) {
      throw new ConflictException(`Fuel receipt '${dto.receipt_number}' already recorded`);
    }

    const vehicle = await this.vehicleRepo.findOne({
      where: { company_id: companyId, id: dto.vehicle_id },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    const prevOdo = Number(vehicle.current_odometer_km || 0);
    if (Number(dto.odometer_km) < prevOdo) {
      await this.audit.recordSecurityEvent(companyId, userId, {
        category: 'FUEL_ODOMETER_ROLLBACK',
        severity: 'HIGH',
        outcome: 'BLOCKED',
        module_code: 'M15',
        entity_type: 'vehicle',
        entity_id: vehicle.id,
        summary: `Blocked fuel receipt ${dto.receipt_number}: odometer ${dto.odometer_km} < ${prevOdo}`,
        is_suspicious: true,
      });
      throw new BadRequestException(
        `Fuel odometer (${dto.odometer_km} km) cannot be below vehicle odometer (${prevOdo} km)`,
      );
    }

    const distanceKm = Number(dto.odometer_km) - prevOdo;
    const totalCost = Number(dto.litres) * Number(dto.price_per_litre_lkr);
    const efficiency =
      distanceKm > 0 && Number(dto.litres) > 0
        ? (distanceKm / Number(dto.litres)).toFixed(2)
        : null;

    const fuel = this.fuelRepo.create({
      company_id: companyId,
      vehicle_id: vehicle.id,
      trip_id: dto.trip_id ?? null,
      receipt_number: dto.receipt_number,
      fuel_station: dto.fuel_station ?? null,
      fuel_type: dto.fuel_type ?? vehicle.fuel_type ?? 'DIESEL',
      litres: Number(dto.litres).toFixed(2),
      price_per_litre_lkr: Number(dto.price_per_litre_lkr).toFixed(2),
      total_cost_lkr: totalCost.toFixed(2),
      odometer_km: Number(dto.odometer_km).toFixed(2),
      previous_odometer_km: prevOdo.toFixed(2),
      distance_km: distanceKm.toFixed(2),
      fuel_efficiency_km_per_l: efficiency,
      fueled_at: dto.fueled_at ? new Date(dto.fueled_at) : new Date(),
      recorded_by: userId,
      notes: dto.notes ?? null,
    });
    const saved = await this.fuelRepo.save(fuel);

    vehicle.current_odometer_km = Number(dto.odometer_km).toFixed(2);
    await this.vehicleRepo.save(vehicle);

    if (dto.trip_id) {
      const trip = await this.tripRepo.findOne({ where: { company_id: companyId, id: dto.trip_id } });
      if (trip) {
        trip.fuel_cost_lkr = (Number(trip.fuel_cost_lkr || 0) + totalCost).toFixed(2);
        trip.total_trip_cost_lkr = (
          Number(trip.fuel_cost_lkr) +
          Number(trip.driver_advance_lkr || 0) +
          Number(trip.other_expenses_lkr || 0)
        ).toFixed(2);
        await this.tripRepo.save(trip);
      }
    }

    return saved;
  }

  async createMaintenanceOrder(companyId: string, userId: string, dto: CreateM15MaintenanceDto) {
    const vehicle = await this.vehicleRepo.findOne({
      where: { company_id: companyId, id: dto.vehicle_id },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    const maint = this.maintRepo.create({
      company_id: companyId,
      vehicle_id: vehicle.id,
      maintenance_number: this.codePrefix('MNT'),
      maintenance_type: dto.maintenance_type,
      issue_description: dto.issue_description,
      service_vendor: dto.service_vendor ?? null,
      estimated_cost_lkr: Number(dto.estimated_cost_lkr ?? 0).toFixed(2),
      odometer_at_service_km: Number(
        dto.odometer_at_service_km ?? vehicle.current_odometer_km ?? 0,
      ).toFixed(2),
      next_service_due_km:
        dto.next_service_due_km !== undefined ? Number(dto.next_service_due_km).toFixed(2) : null,
      next_service_due_date: dto.next_service_due_date ?? null,
      status: 'IN_PROGRESS',
      reported_by: userId,
      started_at: new Date(),
    });
    const saved = await this.maintRepo.save(maint);

    vehicle.status = 'UNDER_MAINTENANCE';
    await this.vehicleRepo.save(vehicle);

    await this.audit.recordSecurityEvent(companyId, userId, {
      category: 'VEHICLE_MAINTENANCE',
      module_code: 'M15',
      entity_type: 'm15_vehicle_maintenance',
      entity_id: saved.id,
      summary: `Placed ${vehicle.registration_number} UNDER_MAINTENANCE (${saved.maintenance_number})`,
    });
    return saved;
  }

  async releaseVehicleFromMaintenance(
    companyId: string,
    userId: string,
    maintenanceId: string,
    dto: ReleaseM15MaintenanceDto,
  ) {
    const maint = await this.maintRepo.findOne({
      where: { company_id: companyId, id: maintenanceId },
    });
    if (!maint) throw new NotFoundException('Maintenance record not found');
    if (maint.status === 'COMPLETED') {
      throw new BadRequestException('Maintenance order is already completed');
    }
    if (maint.reported_by === userId) {
      await this.audit.recordSecurityEvent(companyId, userId, {
        category: 'SOD_VIOLATION',
        severity: 'HIGH',
        outcome: 'BLOCKED',
        module_code: 'M15',
        entity_type: 'm15_vehicle_maintenance',
        entity_id: maint.id,
        summary: `Blocked self-release of maintenance order ${maint.maintenance_number}`,
        is_suspicious: true,
      });
      throw new ForbiddenException(
        'Segregation of duties: the employee who logged maintenance cannot self-release the vehicle',
      );
    }

    maint.actual_cost_lkr = Number(dto.actual_cost_lkr).toFixed(2);
    maint.status = 'COMPLETED';
    maint.released_by = userId;
    maint.released_at = new Date();
    maint.completed_at = new Date();
    maint.release_notes = dto.release_notes ?? null;
    const saved = await this.maintRepo.save(maint);

    const remainingOpen = await this.maintRepo.findOne({
      where: {
        company_id: companyId,
        vehicle_id: maint.vehicle_id,
        status: In(['IN_PROGRESS', 'AWAITING_RELEASE']),
      },
    });
    if (!remainingOpen) {
      const vehicle = await this.vehicleRepo.findOne({
        where: { company_id: companyId, id: maint.vehicle_id },
      });
      if (vehicle) {
        vehicle.status = 'AVAILABLE';
        await this.vehicleRepo.save(vehicle);
      }
    }

    await this.audit.recordSecurityEvent(companyId, userId, {
      category: 'MAINTENANCE_RELEASE',
      module_code: 'M15',
      entity_type: 'm15_vehicle_maintenance',
      entity_id: saved.id,
      summary: `Released maintenance ${saved.maintenance_number} (LKR ${saved.actual_cost_lkr})`,
    });
    return saved;
  }

  async addTripExpense(
    companyId: string,
    userId: string,
    tripId: string,
    dto: AddM15TripExpenseDto,
  ) {
    const trip = await this.tripRepo.findOne({ where: { company_id: companyId, id: tripId } });
    if (!trip) throw new NotFoundException('Trip not found');

    const exp = this.expenseRepo.create({
      company_id: companyId,
      trip_id: trip.id,
      expense_category: dto.expense_category,
      amount_lkr: Number(dto.amount_lkr).toFixed(2),
      receipt_ref: dto.receipt_ref ?? null,
      description: dto.description ?? null,
      recorded_by: userId,
    });
    const saved = await this.expenseRepo.save(exp);

    const amt = Number(dto.amount_lkr);
    if (dto.expense_category === 'FUEL') {
      trip.fuel_cost_lkr = (Number(trip.fuel_cost_lkr || 0) + amt).toFixed(2);
    } else if (dto.expense_category === 'DRIVER_ALLOWANCE') {
      trip.driver_advance_lkr = (Number(trip.driver_advance_lkr || 0) + amt).toFixed(2);
    } else {
      trip.other_expenses_lkr = (Number(trip.other_expenses_lkr || 0) + amt).toFixed(2);
    }
    trip.total_trip_cost_lkr = (
      Number(trip.fuel_cost_lkr || 0) +
      Number(trip.driver_advance_lkr || 0) +
      Number(trip.other_expenses_lkr || 0)
    ).toFixed(2);
    await this.tripRepo.save(trip);

    return saved;
  }

  async allocateTripCost(
    companyId: string,
    userId: string,
    tripId: string,
    dto: AllocateM15CostDto,
  ) {
    const trip = await this.tripRepo.findOne({ where: { company_id: companyId, id: tripId } });
    if (!trip) throw new NotFoundException('Trip not found');

    if (
      trip.ownership_classification === 'CUSTOMER_OWNED' &&
      dto.allocation_target === 'LANDED_PADDY_COST'
    ) {
      throw new BadRequestException(
        'Customer-owned paddy transport costs cannot be allocated to company LANDED_PADDY_COST',
      );
    }

    const alloc = this.allocRepo.create({
      company_id: companyId,
      trip_id: trip.id,
      allocation_target: dto.allocation_target,
      target_reference_id: dto.target_reference_id ?? null,
      ownership_classification: trip.ownership_classification,
      allocated_amount_lkr: Number(dto.allocated_amount_lkr).toFixed(2),
      allocation_basis: dto.allocation_basis ?? 'ACTUAL_TRIP_COST',
      notes: dto.notes ?? null,
      allocated_by: userId,
    });
    const saved = await this.allocRepo.save(alloc);

    await this.audit.recordSecurityEvent(companyId, userId, {
      category: 'TRANSPORT_COST_ALLOCATION',
      module_code: 'M15',
      entity_type: 'm15_cost_allocation',
      entity_id: saved.id,
      summary: `Allocated LKR ${saved.allocated_amount_lkr} from ${trip.trip_number} to ${saved.allocation_target}`,
    });
    return saved;
  }

  async closeTrip(companyId: string, userId: string, tripId: string, dto: CloseM15TripDto) {
    const trip = await this.tripRepo.findOne({ where: { company_id: companyId, id: tripId } });
    if (!trip) throw new NotFoundException('Trip not found');
    if (trip.status === 'COMPLETED') {
      throw new BadRequestException('Trip is already closed');
    }

    const startOdo = Number(trip.start_odometer_km || 0);
    if (Number(dto.end_odometer_km) < startOdo) {
      throw new BadRequestException(
        `End odometer (${dto.end_odometer_km} km) cannot be below start odometer (${startOdo} km)`,
      );
    }

    const stops = await this.stopRepo.find({ where: { company_id: companyId, trip_id: trip.id } });
    const unconfirmedStop = stops.find((s) => s.status !== 'CONFIRMED');
    if (unconfirmedStop) {
      throw new BadRequestException(
        `Cannot close trip: stop #${unconfirmedStop.stop_sequence} (${unconfirmedStop.location_name}) is not confirmed`,
      );
    }

    const distanceKm = Number(dto.end_odometer_km) - startOdo;
    trip.end_odometer_km = Number(dto.end_odometer_km).toFixed(2);
    trip.distance_km = distanceKm.toFixed(2);
    if (dto.actual_load_kg !== undefined) {
      trip.actual_load_kg = Number(dto.actual_load_kg).toFixed(2);
    }

    // Apply contractor PER_KM or PER_KG rate snapshot on close if applicable
    if (trip.contractor_id && trip.applied_rate_model && trip.applied_rate_lkr) {
      const rate = Number(trip.applied_rate_lkr);
      let contractorCost = 0;
      if (trip.applied_rate_model === 'PER_KM') contractorCost = distanceKm * rate;
      if (trip.applied_rate_model === 'PER_KG') {
        contractorCost = Number(trip.actual_load_kg || trip.planned_load_kg || 0) * rate;
      }
      if (trip.applied_rate_model === 'PER_STOP') contractorCost = stops.length * rate;
      if (contractorCost > 0) {
        trip.other_expenses_lkr = (Number(trip.other_expenses_lkr || 0) + contractorCost).toFixed(2);
      }
    }

    trip.total_trip_cost_lkr = (
      Number(trip.fuel_cost_lkr || 0) +
      Number(trip.driver_advance_lkr || 0) +
      Number(trip.other_expenses_lkr || 0)
    ).toFixed(2);
    trip.status = 'COMPLETED';
    trip.trip_closed_at = new Date();
    if (dto.notes) trip.notes = dto.notes;
    const saved = await this.tripRepo.save(trip);

    if (trip.transport_request_id) {
      const req = await this.requestRepo.findOne({
        where: { company_id: companyId, id: trip.transport_request_id },
      });
      if (req) {
        req.status = 'COMPLETED';
        await this.requestRepo.save(req);
      }
    }

    const [vehicle, driver] = await Promise.all([
      this.vehicleRepo.findOne({ where: { company_id: companyId, id: trip.vehicle_id } }),
      this.driverRepo.findOne({ where: { company_id: companyId, id: trip.driver_id } }),
    ]);

    if (vehicle) {
      if (Number(dto.end_odometer_km) > Number(vehicle.current_odometer_km || 0)) {
        vehicle.current_odometer_km = Number(dto.end_odometer_km).toFixed(2);
      }
      if (vehicle.status === 'ON_TRIP') vehicle.status = 'AVAILABLE';
      await this.vehicleRepo.save(vehicle);
    }
    if (driver && driver.availability_status === 'ON_DUTY') {
      driver.availability_status = 'AVAILABLE';
      await this.driverRepo.save(driver);
    }

    await this.audit.recordSecurityEvent(companyId, userId, {
      category: 'TRIP_CLOSED',
      module_code: 'M15',
      entity_type: 'transport_trip',
      entity_id: saved.id,
      summary: `Closed trip ${saved.trip_number}: ${saved.distance_km} km, LKR ${saved.total_trip_cost_lkr}`,
    });

    return saved;
  }
}
