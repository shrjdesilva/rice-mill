import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  MaintenanceWorkOrderEntity,
  MillMachineEntity,
  SupplierEntity,
  SupplierPurchaseOrderEntity,
  UtilityLogEntity,
} from './entities/operations-support.entity.js';
import {
  CompleteWorkOrderDto,
  CreateMachineDto,
  CreateSupplierDto,
  CreateSupplierPoDto,
  CreateWorkOrderDto,
  RecordUtilityLogDto,
  ThreeWayMatchPoDto,
} from './dto/operations-support.dto.js';
import { AuditService } from '../audit/audit.service.js';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class OperationsSupportService {
  constructor(
    @InjectRepository(SupplierEntity)
    private readonly supplierRepository: Repository<SupplierEntity>,
    @InjectRepository(SupplierPurchaseOrderEntity)
    private readonly poRepository: Repository<SupplierPurchaseOrderEntity>,
    @InjectRepository(MillMachineEntity)
    private readonly machineRepository: Repository<MillMachineEntity>,
    @InjectRepository(MaintenanceWorkOrderEntity)
    private readonly workOrderRepository: Repository<MaintenanceWorkOrderEntity>,
    @InjectRepository(UtilityLogEntity)
    private readonly utilityRepository: Repository<UtilityLogEntity>,
    private readonly auditService: AuditService,
  ) {}

  // ==================== M17: SUPPLIERS & 3-WAY PO MATCHING ====================

  async listSuppliers(companyId: string) {
    return this.supplierRepository.find({
      where: { company_id: companyId },
      order: { supplier_code: 'ASC' },
    });
  }

  async createSupplier(companyId: string, actorUserId: string, dto: CreateSupplierDto) {
    const count = await this.supplierRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const code = `SUP-${String(count + 1).padStart(5, '0')}`;
    const saved = await this.supplierRepository.save(
      this.supplierRepository.create({
        company_id: companyId,
        supplier_code: code,
        name: dto.name.trim(),
        category: dto.category || 'GENERAL',
        phone: dto.phone.trim(),
        email: dto.email?.trim() || null,
        address: dto.address?.trim() || null,
        tax_reg_no: dto.tax_reg_no?.trim() || null,
        status: 'active',
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SUPPLIER_CREATED',
      entity_type: 'supplier',
      entity_id: saved.id,
      new_values: { supplier_code: saved.supplier_code, name: saved.name },
    });
    return saved;
  }

  async listPurchaseOrders(companyId: string) {
    return this.poRepository.find({
      where: { company_id: companyId },
      relations: ['supplier'],
      order: { po_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createPurchaseOrder(companyId: string, actorUserId: string, dto: CreateSupplierPoDto) {
    const supplier = await this.supplierRepository.findOne({
      where: { id: dto.supplier_id, company_id: companyId },
    });
    if (!supplier) throw new NotFoundException('Supplier not found');

    const count = await this.poRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const poNumber = `PO-${String(count + 1).padStart(5, '0')}`;

    const saved = await this.poRepository.save(
      this.poRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        po_number: poNumber,
        supplier_id: supplier.id,
        po_date: dto.po_date,
        description: dto.description.trim(),
        total_amount_lkr: round2(dto.total_amount_lkr).toFixed(2),
        grn_received_amount_lkr: '0.00',
        invoiced_amount_lkr: '0.00',
        three_way_match_status: 'PENDING',
        status: 'PENDING_APPROVAL',
        submitted_by: actorUserId,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SUPPLIER_PO_CREATED',
      entity_type: 'supplier_purchase_order',
      entity_id: saved.id,
      new_values: { po_number: saved.po_number, total_amount_lkr: saved.total_amount_lkr },
    });
    return saved;
  }

  async approvePurchaseOrder(id: string, companyId: string, actorUserId: string) {
    const po = await this.poRepository.findOne({ where: { id, company_id: companyId } });
    if (!po) throw new NotFoundException('Purchase order not found');
    if (po.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Only PENDING_APPROVAL purchase orders can be approved');
    }
    if (po.submitted_by === actorUserId) {
      throw new ForbiddenException('Segregation of duties: PO submitter cannot self-approve');
    }

    po.status = 'APPROVED';
    po.approved_by = actorUserId;
    po.approved_at = new Date();
    const saved = await this.poRepository.save(po);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SUPPLIER_PO_APPROVED',
      entity_type: 'supplier_purchase_order',
      entity_id: saved.id,
      new_values: { status: 'APPROVED' },
    });
    return saved;
  }

  async recordThreeWayMatch(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: ThreeWayMatchPoDto,
  ) {
    const po = await this.poRepository.findOne({ where: { id, company_id: companyId } });
    if (!po) throw new NotFoundException('Purchase order not found');
    if (po.status !== 'APPROVED' && po.status !== 'RECEIVED') {
      throw new BadRequestException('PO must be APPROVED before 3-way matching');
    }

    const poAmt = Number(po.total_amount_lkr);
    const grnAmt = round2(dto.grn_received_amount_lkr);
    const invAmt = round2(dto.invoiced_amount_lkr);
    const matched = poAmt === grnAmt && grnAmt === invAmt;

    po.grn_received_amount_lkr = grnAmt.toFixed(2);
    po.invoiced_amount_lkr = invAmt.toFixed(2);
    po.three_way_match_status = matched ? 'MATCHED' : 'VARIANCE_FLAGGED';
    po.status = matched ? 'INVOICED' : 'RECEIVED';

    const saved = await this.poRepository.save(po);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SUPPLIER_PO_THREE_WAY_MATCH',
      entity_type: 'supplier_purchase_order',
      entity_id: saved.id,
      new_values: {
        po_amount: poAmt,
        grn_amount: grnAmt,
        invoiced_amount: invAmt,
        three_way_match_status: saved.three_way_match_status,
      },
    });
    return saved;
  }

  // ==================== M26: MACHINES & MAINTENANCE ====================

  async listMachines(companyId: string) {
    return this.machineRepository.find({
      where: { company_id: companyId },
      order: { machine_code: 'ASC' },
    });
  }

  async createMachine(companyId: string, actorUserId: string, dto: CreateMachineDto) {
    const count = await this.machineRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const code = `MCH-${String(count + 1).padStart(5, '0')}`;
    const saved = await this.machineRepository.save(
      this.machineRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        machine_code: code,
        name: dto.name.trim(),
        machine_type: dto.machine_type,
        status: 'OPERATIONAL',
        next_service_date: dto.next_service_date || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'MACHINE_REGISTERED',
      entity_type: 'mill_machine',
      entity_id: saved.id,
      new_values: { machine_code: saved.machine_code, name: saved.name },
    });
    return saved;
  }

  async listWorkOrders(companyId: string) {
    return this.workOrderRepository.find({
      where: { company_id: companyId },
      relations: ['machine'],
      order: { reported_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createWorkOrder(companyId: string, actorUserId: string, dto: CreateWorkOrderDto) {
    const machine = await this.machineRepository.findOne({
      where: { id: dto.machine_id, company_id: companyId },
    });
    if (!machine) throw new NotFoundException('Machine not found');

    const count = await this.workOrderRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const woNumber = `MWO-${String(count + 1).padStart(5, '0')}`;

    machine.status = dto.maintenance_type === 'BREAKDOWN' ? 'BREAKDOWN' : 'UNDER_MAINTENANCE';
    await this.machineRepository.save(machine);

    const saved = await this.workOrderRepository.save(
      this.workOrderRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        work_order_number: woNumber,
        machine_id: machine.id,
        maintenance_type: dto.maintenance_type,
        reported_date: dto.reported_date,
        status: 'OPEN',
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'MAINTENANCE_WORK_ORDER_OPENED',
      entity_type: 'maintenance_work_order',
      entity_id: saved.id,
      new_values: { work_order_number: saved.work_order_number, machine_status: machine.status },
    });
    return saved;
  }

  async completeWorkOrder(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: CompleteWorkOrderDto,
  ) {
    const wo = await this.workOrderRepository.findOne({
      where: { id, company_id: companyId },
      relations: ['machine'],
    });
    if (!wo) throw new NotFoundException('Work order not found');
    if (wo.status === 'COMPLETED') {
      throw new BadRequestException('Work order is already completed');
    }

    const totalCost = round2(dto.spare_parts_cost_lkr + dto.labour_cost_lkr);
    wo.downtime_hours = round2(dto.downtime_hours).toFixed(2);
    wo.spare_parts_cost_lkr = round2(dto.spare_parts_cost_lkr).toFixed(2);
    wo.labour_cost_lkr = round2(dto.labour_cost_lkr).toFixed(2);
    wo.total_cost_lkr = totalCost.toFixed(2);
    wo.status = 'COMPLETED';
    wo.completed_at = new Date();
    if (dto.notes) wo.notes = dto.notes.trim();

    const saved = await this.workOrderRepository.save(wo);

    if (wo.machine) {
      wo.machine.status = 'OPERATIONAL';
      wo.machine.last_service_date = new Date().toISOString().slice(0, 10);
      await this.machineRepository.save(wo.machine);
    }

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'MAINTENANCE_WORK_ORDER_COMPLETED',
      entity_type: 'maintenance_work_order',
      entity_id: saved.id,
      new_values: { total_cost_lkr: saved.total_cost_lkr, downtime_hours: saved.downtime_hours },
    });
    return saved;
  }

  // ==================== M27: UTILITIES & ENERGY ====================

  async listUtilityLogs(companyId: string, millId?: string) {
    return this.utilityRepository.find({
      where: millId ? { company_id: companyId, mill_id: millId } : { company_id: companyId },
      order: { log_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async recordUtilityLog(companyId: string, actorUserId: string, dto: RecordUtilityLogDto) {
    let units = dto.consumption_units ?? 0;
    if (dto.meter_reading_start != null && dto.meter_reading_end != null) {
      if (dto.meter_reading_end < dto.meter_reading_start) {
        throw new BadRequestException('Meter end reading cannot be less than start reading');
      }
      units = round2(dto.meter_reading_end - dto.meter_reading_start);
    }
    if (units <= 0) {
      throw new BadRequestException('Consumption units must be greater than 0');
    }

    const totalCost = round2(units * dto.unit_rate_lkr);

    const saved = await this.utilityRepository.save(
      this.utilityRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        log_date: dto.log_date,
        utility_type: dto.utility_type,
        meter_reading_start:
          dto.meter_reading_start != null ? round2(dto.meter_reading_start).toFixed(2) : null,
        meter_reading_end:
          dto.meter_reading_end != null ? round2(dto.meter_reading_end).toFixed(2) : null,
        consumption_units: round2(units).toFixed(2),
        unit_of_measure: dto.unit_of_measure?.trim() || 'kWh',
        unit_rate_lkr: dto.unit_rate_lkr.toFixed(4),
        total_cost_lkr: totalCost.toFixed(2),
        recorded_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'UTILITY_CONSUMPTION_LOGGED',
      entity_type: 'utility_log',
      entity_id: saved.id,
      new_values: {
        utility_type: saved.utility_type,
        consumption_units: saved.consumption_units,
        total_cost_lkr: saved.total_cost_lkr,
      },
    });
    return saved;
  }
}
