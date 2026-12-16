import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  DriverEntity,
  PaddyPurchaseEntity,
  TransportTripEntity,
  VehicleEntity,
  WeighbridgeDeviceEntity,
  WeighbridgeTicketEntity,
} from './entities/procurement.entity.js';
import {
  CompleteTareWeightDto,
  CreateDriverDto,
  CreatePaddyPurchaseDto,
  CreateTransportTripDto,
  CreateVehicleDto,
  CreateWeighbridgeDeviceDto,
  CreateWeighbridgeTicketDto,
} from './dto/procurement.dto.js';
import { FarmerEntity } from '../farmers/entities/farmer.entity.js';
import { PaddyVarietyEntity } from '../paddy-pricing/entities/paddy-pricing.entity.js';
import { PaddyPricingService } from '../paddy-pricing/paddy-pricing.service.js';
import { AuditService } from '../audit/audit.service.js';
import {
  MovementDirection,
  MovementType,
  OwnershipType,
  PaddyLotEntity,
  PaddyLotStatus,
  StockMovementEntity,
} from '../inventory-production/entities/inventory-production.entity.js';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class ProcurementService {
  constructor(
    @InjectRepository(VehicleEntity)
    private readonly vehicleRepository: Repository<VehicleEntity>,
    @InjectRepository(DriverEntity)
    private readonly driverRepository: Repository<DriverEntity>,
    @InjectRepository(TransportTripEntity)
    private readonly tripRepository: Repository<TransportTripEntity>,
    @InjectRepository(WeighbridgeDeviceEntity)
    private readonly deviceRepository: Repository<WeighbridgeDeviceEntity>,
    @InjectRepository(WeighbridgeTicketEntity)
    private readonly ticketRepository: Repository<WeighbridgeTicketEntity>,
    @InjectRepository(PaddyPurchaseEntity)
    private readonly purchaseRepository: Repository<PaddyPurchaseEntity>,
    @InjectRepository(FarmerEntity)
    private readonly farmerRepository: Repository<FarmerEntity>,
    @InjectRepository(PaddyVarietyEntity)
    private readonly varietyRepository: Repository<PaddyVarietyEntity>,
    private readonly pricingService: PaddyPricingService,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // ==================== M15: FLEET & TRANSPORT ====================

  async listVehicles(companyId: string): Promise<VehicleEntity[]> {
    return this.vehicleRepository.find({
      where: { company_id: companyId },
      order: { registration_number: 'ASC' },
    });
  }

  async createVehicle(companyId: string, actorUserId: string, dto: CreateVehicleDto) {
    const reg = dto.registration_number.trim().toUpperCase();
    const existing = await this.vehicleRepository.findOne({
      where: { company_id: companyId, registration_number: reg },
    });
    if (existing) {
      throw new ConflictException(`Vehicle ${reg} already exists`);
    }

    const saved = await this.vehicleRepository.save(
      this.vehicleRepository.create({
        company_id: companyId,
        registration_number: reg,
        vehicle_type: dto.vehicle_type || 'LORRY',
        ownership_type: dto.ownership_type || 'COMPANY_OWNED',
        capacity_kg: dto.capacity_kg != null ? dto.capacity_kg.toFixed(2) : null,
        tare_weight_kg: dto.tare_weight_kg != null ? dto.tare_weight_kg.toFixed(2) : null,
        status: 'active',
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'VEHICLE_REGISTERED',
      entity_type: 'vehicle',
      entity_id: saved.id,
      new_values: { registration_number: saved.registration_number },
    });
    return saved;
  }

  async listDrivers(companyId: string): Promise<DriverEntity[]> {
    return this.driverRepository.find({
      where: { company_id: companyId },
      order: { full_name: 'ASC' },
    });
  }

  async createDriver(companyId: string, actorUserId: string, dto: CreateDriverDto) {
    const license = dto.license_number.trim().toUpperCase();
    const existing = await this.driverRepository.findOne({
      where: { company_id: companyId, license_number: license },
    });
    if (existing) {
      throw new ConflictException(`Driver with license ${license} already exists`);
    }

    const saved = await this.driverRepository.save(
      this.driverRepository.create({
        company_id: companyId,
        full_name: dto.full_name.trim(),
        license_number: license,
        phone: dto.phone.trim(),
        status: 'active',
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'DRIVER_REGISTERED',
      entity_type: 'driver',
      entity_id: saved.id,
      new_values: { full_name: saved.full_name, license_number: saved.license_number },
    });
    return saved;
  }

  async listTrips(companyId: string, millId?: string): Promise<TransportTripEntity[]> {
    return this.tripRepository.find({
      where: millId ? { company_id: companyId, mill_id: millId } : { company_id: companyId },
      relations: ['vehicle', 'driver'],
      order: { trip_date: 'DESC', created_at: 'DESC' },
    });
  }

  async createTrip(companyId: string, actorUserId: string, dto: CreateTransportTripDto) {
    const [vehicle, driver] = await Promise.all([
      this.vehicleRepository.findOne({ where: { id: dto.vehicle_id, company_id: companyId } }),
      this.driverRepository.findOne({ where: { id: dto.driver_id, company_id: companyId } }),
    ]);
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    if (!driver) throw new NotFoundException('Driver not found');

    const count = await this.tripRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const tripNumber = `TRP-${String(count + 1).padStart(5, '0')}`;

    const fuel = dto.fuel_cost_lkr ?? 0;
    const advance = dto.driver_advance_lkr ?? 0;
    const other = dto.other_expenses_lkr ?? 0;
    const total = round2(fuel + advance + other);

    const saved = await this.tripRepository.save(
      this.tripRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        trip_number: tripNumber,
        trip_type: dto.trip_type || 'FIELD_COLLECTION',
        vehicle_id: vehicle.id,
        driver_id: driver.id,
        origin_location: dto.origin_location.trim(),
        destination_location: dto.destination_location.trim(),
        trip_date: dto.trip_date,
        fuel_cost_lkr: fuel.toFixed(2),
        driver_advance_lkr: advance.toFixed(2),
        other_expenses_lkr: other.toFixed(2),
        total_trip_cost_lkr: total.toFixed(2),
        status: 'PLANNED',
        notes: dto.notes?.trim() || null,
        created_by: actorUserId,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'TRANSPORT_TRIP_CREATED',
      entity_type: 'transport_trip',
      entity_id: saved.id,
      new_values: { trip_number: saved.trip_number, total_trip_cost_lkr: saved.total_trip_cost_lkr },
    });
    return saved;
  }

  // ==================== M14: WEIGHBRIDGE & XK315A REGISTRY ====================

  async listWeighbridgeDevices(companyId: string): Promise<WeighbridgeDeviceEntity[]> {
    return this.deviceRepository.find({
      where: { company_id: companyId },
      order: { device_code: 'ASC' },
    });
  }

  async createWeighbridgeDevice(
    companyId: string,
    actorUserId: string,
    dto: CreateWeighbridgeDeviceDto,
  ) {
    const code = dto.device_code.trim().toUpperCase();
    const existing = await this.deviceRepository.findOne({
      where: { company_id: companyId, device_code: code },
    });
    if (existing) {
      throw new ConflictException(`Weighbridge device ${code} already exists`);
    }

    const saved = await this.deviceRepository.save(
      this.deviceRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        device_code: code,
        model: dto.model?.trim() || 'XK315A',
        connection_type: 'RS232_DB9',
        com_port: dto.com_port?.trim() || null,
        baud_rate: dto.baud_rate ?? 9600,
        data_bits: 8,
        parity: 'NONE',
        stop_bits: 1,
        protocol_verified: false, // Never assumed verified without physical hardware evidence
        last_calibration_date: dto.last_calibration_date || null,
        status: 'active',
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'WEIGHBRIDGE_DEVICE_REGISTERED',
      entity_type: 'weighbridge_device',
      entity_id: saved.id,
      new_values: { device_code: saved.device_code, model: saved.model, protocol_verified: false },
    });
    return saved;
  }

  async listWeighbridgeTickets(
    companyId: string,
    millId?: string,
  ): Promise<WeighbridgeTicketEntity[]> {
    return this.ticketRepository.find({
      where: millId ? { company_id: companyId, mill_id: millId } : { company_id: companyId },
      order: { created_at: 'DESC' },
      take: 100,
    });
  }

  async createWeighbridgeTicket(
    companyId: string,
    actorUserId: string,
    dto: CreateWeighbridgeTicketDto,
  ) {
    if (dto.tare_weight_kg != null && dto.tare_weight_kg >= dto.gross_weight_kg) {
      throw new BadRequestException('Tare weight must be strictly less than gross weight');
    }

    const count = await this.ticketRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const ticketNumber = `WB-${String(count + 1).padStart(5, '0')}`;
    const netWeight =
      dto.tare_weight_kg != null ? round2(dto.gross_weight_kg - dto.tare_weight_kg) : null;

    const saved = await this.ticketRepository.save(
      this.ticketRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        ticket_number: ticketNumber,
        device_id: dto.device_id || null,
        entry_mode: dto.entry_mode || 'MANUAL_AUTHORIZED',
        vehicle_number: dto.vehicle_number.trim().toUpperCase(),
        driver_name: dto.driver_name?.trim() || null,
        farmer_id: dto.farmer_id || null,
        trip_id: dto.trip_id || null,
        gross_weight_kg: round2(dto.gross_weight_kg).toFixed(2),
        tare_weight_kg: dto.tare_weight_kg != null ? round2(dto.tare_weight_kg).toFixed(2) : null,
        net_weight_kg: netWeight != null ? netWeight.toFixed(2) : null,
        raw_serial_payload: dto.raw_serial_payload || null,
        status: netWeight != null ? 'COMPLETED' : 'OPEN_GROSS',
        captured_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'WEIGHBRIDGE_TICKET_CREATED',
      entity_type: 'weighbridge_ticket',
      entity_id: saved.id,
      new_values: {
        ticket_number: saved.ticket_number,
        gross_weight_kg: saved.gross_weight_kg,
        tare_weight_kg: saved.tare_weight_kg,
        net_weight_kg: saved.net_weight_kg,
        status: saved.status,
      },
    });
    return saved;
  }

  async completeTicketTare(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: CompleteTareWeightDto,
  ) {
    const ticket = await this.ticketRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!ticket) throw new NotFoundException('Weighbridge ticket not found');
    if (ticket.status !== 'OPEN_GROSS') {
      throw new ForbiddenException(
        'Completed or voided weighbridge tickets are immutable and cannot be edited',
      );
    }

    const gross = Number(ticket.gross_weight_kg);
    if (dto.tare_weight_kg >= gross) {
      throw new BadRequestException('Tare weight must be strictly less than gross weight');
    }

    const net = round2(gross - dto.tare_weight_kg);
    ticket.tare_weight_kg = round2(dto.tare_weight_kg).toFixed(2);
    ticket.net_weight_kg = net.toFixed(2);
    ticket.status = 'COMPLETED';
    if (dto.raw_serial_payload) {
      ticket.raw_serial_payload = ticket.raw_serial_payload
        ? `${ticket.raw_serial_payload}\nTARE: ${dto.raw_serial_payload}`
        : dto.raw_serial_payload;
    }

    const saved = await this.ticketRepository.save(ticket);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'WEIGHBRIDGE_TICKET_COMPLETED',
      entity_type: 'weighbridge_ticket',
      entity_id: saved.id,
      new_values: {
        gross_weight_kg: saved.gross_weight_kg,
        tare_weight_kg: saved.tare_weight_kg,
        net_weight_kg: saved.net_weight_kg,
      },
    });
    return saved;
  }

  async verifyWeighbridgeTicket(id: string, companyId: string, actorUserId: string) {
    const ticket = await this.ticketRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!ticket) throw new NotFoundException('Weighbridge ticket not found');
    if (ticket.status !== 'COMPLETED') {
      throw new BadRequestException('Only COMPLETED tickets can be verified');
    }

    ticket.status = 'VERIFIED';
    ticket.verified_by = actorUserId;
    ticket.verified_at = new Date();
    const saved = await this.ticketRepository.save(ticket);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'WEIGHBRIDGE_TICKET_VERIFIED',
      entity_type: 'weighbridge_ticket',
      entity_id: saved.id,
      new_values: { status: 'VERIFIED' },
    });
    return saved;
  }

  async voidWeighbridgeTicket(
    id: string,
    companyId: string,
    actorUserId: string,
    voidReason: string,
  ) {
    const ticket = await this.ticketRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!ticket) throw new NotFoundException('Weighbridge ticket not found');
    if (ticket.status === 'VOIDED') {
      throw new BadRequestException('Ticket is already voided');
    }

    ticket.status = 'VOIDED';
    ticket.void_reason = voidReason.trim();
    const saved = await this.ticketRepository.save(ticket);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'WEIGHBRIDGE_TICKET_VOIDED',
      entity_type: 'weighbridge_ticket',
      entity_id: saved.id,
      reason: voidReason.trim(),
      new_values: { status: 'VOIDED' },
    });
    return saved;
  }

  // ==================== M13: PADDY PROCUREMENT ====================

  async listPurchases(
    companyId: string,
    millId?: string,
    status?: string,
  ): Promise<PaddyPurchaseEntity[]> {
    const where: Record<string, unknown> = { company_id: companyId };
    if (millId) where.mill_id = millId;
    if (status) where.status = status;

    return this.purchaseRepository.find({
      where,
      relations: ['farmer', 'variety'],
      order: { purchase_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createPurchase(
    companyId: string,
    actorUserId: string,
    dto: CreatePaddyPurchaseDto,
  ): Promise<PaddyPurchaseEntity> {
    if (dto.tare_weight_kg >= dto.gross_weight_kg) {
      throw new BadRequestException('Tare weight must be strictly less than gross weight');
    }

    const [farmer, variety] = await Promise.all([
      this.farmerRepository.findOne({ where: { id: dto.farmer_id, company_id: companyId } }),
      this.varietyRepository.findOne({ where: { id: dto.variety_id, company_id: companyId } }),
    ]);
    if (!farmer) throw new NotFoundException('Farmer not found in this company');
    if (!variety) throw new NotFoundException('Paddy variety not found in this company');

    const netWeightKg = round2(dto.gross_weight_kg - dto.tare_weight_kg);

    // Use M12 pricing engine to freeze historical price & deductions
    const quote = await this.pricingService.calculatePrice(companyId, {
      variety_id: variety.id,
      quality_grade: dto.quality_grade || 'STANDARD',
      season: dto.season || 'ALL',
      location_district: dto.location_district || farmer.district || undefined,
      effective_date: dto.purchase_date,
      net_weight_kg: netWeightKg,
      moisture_percent: dto.moisture_percent,
      foreign_matter_percent: dto.foreign_matter_percent ?? 0,
      negotiated_rate_per_kg_lkr: dto.negotiated_rate_per_kg_lkr,
    });

    const count = await this.purchaseRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const purchaseNumber = `PUR-${String(count + 1).padStart(5, '0')}`;

    const saved = await this.purchaseRepository.save(
      this.purchaseRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        purchase_number: purchaseNumber,
        procurement_mode: dto.procurement_mode,
        purchase_date: dto.purchase_date,
        farmer_id: farmer.id,
        farm_id: dto.farm_id || null,
        variety_id: variety.id,
        quality_grade: dto.quality_grade || 'STANDARD',
        season: dto.season || 'ALL',
        location_district: dto.location_district || farmer.district || null,
        weighbridge_ticket_id: dto.weighbridge_ticket_id || null,
        trip_id: dto.trip_id || null,
        gross_weight_kg: round2(dto.gross_weight_kg).toFixed(2),
        tare_weight_kg: round2(dto.tare_weight_kg).toFixed(2),
        net_weight_kg: netWeightKg.toFixed(2),
        moisture_percent: round2(dto.moisture_percent).toFixed(2),
        foreign_matter_percent: round2(dto.foreign_matter_percent ?? 0).toFixed(2),
        price_rule_id: quote.price_rule_id,
        base_price_per_kg_lkr: quote.base_price_per_kg_lkr.toFixed(2),
        applied_rate_per_kg_lkr: quote.applied_rate_per_kg_lkr.toFixed(2),
        deduction_weight_kg: quote.deduction_weight_kg.toFixed(2),
        payable_weight_kg: quote.payable_weight_kg.toFixed(2),
        gross_amount_lkr: quote.gross_value_lkr.toFixed(2),
        net_payable_lkr: quote.net_payable_lkr.toFixed(2),
        target_warehouse: dto.target_warehouse?.trim() || 'Main Paddy Warehouse',
        status: 'SUBMITTED',
        submitted_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'PADDY_PURCHASE_SUBMITTED',
      entity_type: 'paddy_purchase',
      entity_id: saved.id,
      new_values: {
        purchase_number: saved.purchase_number,
        procurement_mode: saved.procurement_mode,
        farmer_id: saved.farmer_id,
        net_weight_kg: saved.net_weight_kg,
        payable_weight_kg: saved.payable_weight_kg,
        net_payable_lkr: saved.net_payable_lkr,
      },
    });
    return saved;
  }

  /**
   * Approves a submitted paddy purchase (enforcing Segregation of Duties)
   * and atomically posts accepted COMPANY_OWNED_PADDY stock into paddy_lots + stock_movements.
   */
  async approvePurchase(
    id: string,
    companyId: string,
    actorUserId: string,
    approvalNotes: string,
  ): Promise<PaddyPurchaseEntity> {
    return this.dataSource.transaction(async (manager) => {
      const purchaseRepo = manager.getRepository(PaddyPurchaseEntity);
      const lotRepo = manager.getRepository(PaddyLotEntity);
      const movementRepo = manager.getRepository(StockMovementEntity);

      const purchase = await purchaseRepo.findOne({
        where: { id, company_id: companyId },
        relations: ['farmer', 'variety'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!purchase) {
        throw new NotFoundException('Paddy purchase not found');
      }
      if (purchase.status !== 'SUBMITTED' && purchase.status !== 'VERIFIED') {
        throw new BadRequestException('Only SUBMITTED or VERIFIED purchases can be approved');
      }
      if (purchase.discrepancy_hold) {
        throw new BadRequestException(
          'Purchase is on weight discrepancy hold and requires M07/management resolution before approval',
        );
      }
      if (purchase.submitted_by === actorUserId) {
        throw new ForbiddenException(
          'Segregation of duties: purchase submitter cannot self-approve',
        );
      }

      const lotNumber = `LOT-${purchase.purchase_number}`;
      const lot = await lotRepo.save(
        lotRepo.create({
          lot_number: lotNumber,
          company_id: companyId,
          mill_id: purchase.mill_id,
          warehouse_name: purchase.target_warehouse,
          ownership_type: OwnershipType.COMPANY_OWNED_PADDY,
          owner_reference: purchase.farmer?.farmer_code || purchase.farmer_id,
          owner_name: purchase.farmer?.full_name || null,
          paddy_variety: purchase.variety?.name || 'Paddy',
          grade_code: purchase.quality_grade,
          quantity_received_kg: purchase.payable_weight_kg,
          current_quantity_kg: purchase.payable_weight_kg,
          moisture_percent: purchase.moisture_percent,
          unit_cost_lkr: purchase.applied_rate_per_kg_lkr,
          received_date: new Date(),
          status: PaddyLotStatus.ACTIVE,
          notes: `Posted from approved ${purchase.procurement_mode} purchase ${purchase.purchase_number}`,
          created_by: actorUserId,
        }),
      );

      await movementRepo.save(
        movementRepo.create({
          paddy_lot_id: lot.id,
          company_id: companyId,
          mill_id: purchase.mill_id,
          ownership_type: OwnershipType.COMPANY_OWNED_PADDY,
          owner_reference: purchase.farmer?.farmer_code || purchase.farmer_id,
          movement_type: MovementType.RECEIPT,
          direction: MovementDirection.IN,
          quantity_kg: purchase.payable_weight_kg,
          balance_after_kg: purchase.payable_weight_kg,
          from_location: purchase.procurement_mode,
          to_location: purchase.target_warehouse,
          source_transaction: purchase.purchase_number,
          notes: `Approved paddy purchase receipt (${purchase.purchase_number})`,
          created_by: actorUserId,
        }),
      );

      purchase.status = 'APPROVED';
      purchase.approved_by = actorUserId;
      purchase.approved_at = new Date();
      purchase.approval_notes = approvalNotes.trim();
      purchase.posted_paddy_lot_id = lot.id;

      const saved = await purchaseRepo.save(purchase);

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'PADDY_PURCHASE_APPROVED_AND_POSTED',
        entity_type: 'paddy_purchase',
        entity_id: saved.id,
        reason: approvalNotes.trim(),
        new_values: {
          status: 'APPROVED',
          posted_paddy_lot_id: lot.id,
          lot_number: lot.lot_number,
          payable_weight_kg: saved.payable_weight_kg,
          net_payable_lkr: saved.net_payable_lkr,
        },
      });

      return saved;
    });
  }

  async rejectPurchase(
    id: string,
    companyId: string,
    actorUserId: string,
    approvalNotes: string,
  ): Promise<PaddyPurchaseEntity> {
    const purchase = await this.purchaseRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!purchase) throw new NotFoundException('Paddy purchase not found');
    if (purchase.status !== 'SUBMITTED' && purchase.status !== 'VERIFIED') {
      throw new BadRequestException('Only SUBMITTED or VERIFIED purchases can be rejected');
    }
    if (purchase.submitted_by === actorUserId) {
      throw new ForbiddenException('Segregation of duties: submitter cannot self-review');
    }

    purchase.status = 'REJECTED';
    purchase.approved_by = actorUserId;
    purchase.approved_at = new Date();
    purchase.approval_notes = approvalNotes.trim();

    const saved = await this.purchaseRepository.save(purchase);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'PADDY_PURCHASE_REJECTED',
      entity_type: 'paddy_purchase',
      entity_id: saved.id,
      reason: approvalNotes.trim(),
      new_values: { status: 'REJECTED' },
    });
    return saved;
  }
}
