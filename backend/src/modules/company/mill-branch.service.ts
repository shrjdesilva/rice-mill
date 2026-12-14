import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import {
  BranchEntity,
  CompanyEntity,
  MillEntity,
  WarehouseEntity,
} from './entities/company.entity.js';
import {
  EmployeeLocationAssignmentEntity,
  InterMillTransferEntity,
  MillBusinessConfigEntity,
  MillCapacityEntity,
  MillDepartmentEntity,
  MillInfrastructureEntity,
  MillOperatingScheduleEntity,
  MillShutdownRecordEntity,
  MillStatusHistoryEntity,
} from './entities/mill-branch.entity.js';
import {
  CreateEmployeeLocationAssignmentDto,
  CreateInterMillTransferDto,
  CreateMillCapacityDto,
  CreateMillDepartmentDto,
  CreateMillInfrastructureDto,
  CreateMillScheduleDto,
  ReceiveTransferDto,
  RecordShutdownDto,
  RegisterM02BranchDto,
  RegisterM02MillDto,
  UpsertMillBusinessConfigDto,
} from './dto/mill-branch.dto.js';

export const SUGGESTED_MILL_DEPARTMENTS = [
  { code: 'PADDY-PUR', name: 'Paddy Purchasing' },
  { code: 'WEIGHBRIDGE', name: 'Weighbridge' },
  { code: 'PADDY-REC', name: 'Paddy Receiving' },
  { code: 'PADDY-WH', name: 'Paddy Warehouse' },
  { code: 'DRYING', name: 'Drying' },
  { code: 'MILLING', name: 'Milling' },
  { code: 'QC', name: 'Quality Control' },
  { code: 'PACKAGING', name: 'Packaging' },
  { code: 'FG-WH', name: 'Finished Goods' },
  { code: 'DISPATCH', name: 'Dispatch' },
  { code: 'MAINT', name: 'Maintenance' },
  { code: 'BOILER', name: 'Boiler Operations' },
  { code: 'ADMIN', name: 'Administration' },
  { code: 'SECURITY', name: 'Security' },
];

@Injectable()
export class MillBranchService {
  constructor(
    private readonly auditService: AuditService,
    @InjectRepository(CompanyEntity)
    private readonly companyRepo: Repository<CompanyEntity>,
    @InjectRepository(MillEntity)
    private readonly millRepo: Repository<MillEntity>,
    @InjectRepository(BranchEntity)
    private readonly branchRepo: Repository<BranchEntity>,
    @InjectRepository(WarehouseEntity)
    private readonly warehouseRepo: Repository<WarehouseEntity>,
    @InjectRepository(MillCapacityEntity)
    private readonly capacityRepo: Repository<MillCapacityEntity>,
    @InjectRepository(MillInfrastructureEntity)
    private readonly infraRepo: Repository<MillInfrastructureEntity>,
    @InjectRepository(MillOperatingScheduleEntity)
    private readonly scheduleRepo: Repository<MillOperatingScheduleEntity>,
    @InjectRepository(MillDepartmentEntity)
    private readonly deptRepo: Repository<MillDepartmentEntity>,
    @InjectRepository(EmployeeLocationAssignmentEntity)
    private readonly assignmentRepo: Repository<EmployeeLocationAssignmentEntity>,
    @InjectRepository(MillBusinessConfigEntity)
    private readonly configRepo: Repository<MillBusinessConfigEntity>,
    @InjectRepository(MillStatusHistoryEntity)
    private readonly statusHistoryRepo: Repository<MillStatusHistoryEntity>,
    @InjectRepository(MillShutdownRecordEntity)
    private readonly shutdownRepo: Repository<MillShutdownRecordEntity>,
    @InjectRepository(InterMillTransferEntity)
    private readonly transferRepo: Repository<InterMillTransferEntity>,
  ) {}

  // ==================== 1. Dashboard & Location Hierarchy ====================

  async getDashboardOverview(companyId: string) {
    const [mills, branches, warehouses, openShutdowns, transfers] = await Promise.all([
      this.millRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
      this.branchRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
      this.warehouseRepo.find(),
      this.shutdownRepo.find({ where: { company_id: companyId, status: 'OPEN' } }),
      this.transferRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
    ]);

    const millIds = new Set(mills.map((m) => m.id));
    const companyBranches = branches.filter((b) => b.company_id === companyId || millIds.has(b.mill_id));
    const branchIds = new Set(companyBranches.map((b) => b.id));
    const companyWarehouses = warehouses.filter((w) => branchIds.has(w.branch_id));

    return {
      summary: {
        total_mills: mills.length,
        active_mills: mills.filter((m) => m.status.toUpperCase() === 'ACTIVE').length,
        total_branches: companyBranches.length,
        total_warehouses: companyWarehouses.length,
        active_shutdowns: openShutdowns.length,
        in_transit_transfers: transfers.filter((t) => t.status === 'IN_TRANSIT').length,
      },
      mills,
      branches: companyBranches,
      open_shutdowns: openShutdowns,
      recent_transfers: transfers.slice(0, 15),
    };
  }

  async getCompanyLocationHierarchy(companyId: string) {
    const company = await this.companyRepo.findOne({ where: { id: companyId } });
    if (!company) throw new NotFoundException('Company not found');

    const mills = await this.millRepo.find({ where: { company_id: companyId } });
    const branches = await this.branchRepo.find();
    const warehouses = await this.warehouseRepo.find();

    return {
      company: {
        id: company.id,
        company_code: company.company_code,
        name: company.legal_name || company.name,
        status: company.status,
      },
      mills: mills.map((m) => ({
        id: m.id,
        mill_code: m.mill_code,
        name: m.name,
        mill_type: m.mill_type,
        status: m.status,
        branches: branches
          .filter((b) => b.mill_id === m.id)
          .map((b) => ({
            id: b.id,
            branch_code: b.branch_code,
            name: b.name,
            branch_type: b.branch_type,
            status: b.status,
            warehouses: warehouses
              .filter((w) => w.branch_id === b.id)
              .map((w) => ({ id: w.id, name: w.name, warehouse_type: w.warehouse_type })),
          })),
      })),
    };
  }

  // ==================== 2. Mill & Branch Registration ====================

  async registerMill(dto: RegisterM02MillDto, userId: string): Promise<MillEntity> {
    const company = await this.companyRepo.findOne({ where: { id: dto.company_id } });
    if (!company) throw new NotFoundException('Parent legal company not found');

    const count = await this.millRepo.count({ where: { company_id: dto.company_id } });
    const millCode = (dto.mill_code || `MIL-${String(count + 1).padStart(5, '0')}`)
      .trim()
      .toUpperCase();

    const dupCode = await this.millRepo.findOne({
      where: { company_id: dto.company_id, mill_code: millCode },
    });
    if (dupCode) {
      throw new ConflictException(`Mill code '${millCode}' already exists for this company`);
    }

    const saved = await this.millRepo.save(
      this.millRepo.create({
        company_id: dto.company_id,
        mill_code: millCode,
        name: dto.name.trim(),
        mill_type: dto.mill_type || 'COMMERCIAL_MILL',
        address: dto.address || '',
        phone: dto.phone || '',
        manager_name: dto.manager_name || null,
        gps_latitude: dto.gps_latitude,
        gps_longitude: dto.gps_longitude,
        status: 'DRAFT',
        submitted_by: userId,
      }),
    );

    await this.statusHistoryRepo.save(
      this.statusHistoryRepo.create({
        company_id: dto.company_id,
        mill_id: saved.id,
        previous_status: null,
        new_status: 'DRAFT',
        reason: 'Initial M02 mill registration',
        changed_by: userId,
      }),
    );

    return saved;
  }

  async approveMill(companyId: string, millId: string, approverUserId: string): Promise<MillEntity> {
    const mill = await this.millRepo.findOne({ where: { id: millId, company_id: companyId } });
    if (!mill) throw new NotFoundException('Mill not found in your company scope');
    if (mill.submitted_by && mill.submitted_by === approverUserId) {
      throw new ForbiddenException('Segregation of duties violation: submitter cannot self-approve mill');
    }
    const prev = mill.status;
    mill.status = 'ACTIVE';
    mill.approved_by = approverUserId;
    mill.approved_at = new Date();
    const saved = await this.millRepo.save(mill);

    await this.statusHistoryRepo.save(
      this.statusHistoryRepo.create({
        company_id: companyId,
        mill_id: mill.id,
        previous_status: prev,
        new_status: 'ACTIVE',
        reason: 'Mill registration approved',
        changed_by: approverUserId,
      }),
    );
    return saved;
  }

  async registerBranch(dto: RegisterM02BranchDto, userId: string): Promise<BranchEntity> {
    const mill = await this.millRepo.findOne({
      where: { id: dto.mill_id, company_id: dto.company_id },
    });
    if (!mill) {
      throw new NotFoundException('Linked servicing mill not found under the selected company');
    }

    const count = await this.branchRepo.count({ where: { company_id: dto.company_id } });
    const branchCode = (dto.branch_code || `BRN-${String(count + 1).padStart(5, '0')}`)
      .trim()
      .toUpperCase();

    const dup = await this.branchRepo.findOne({
      where: { company_id: dto.company_id, branch_code: branchCode },
    });
    if (dup) {
      throw new ConflictException(`Branch code '${branchCode}' already exists for this company`);
    }

    return this.branchRepo.save(
      this.branchRepo.create({
        company_id: dto.company_id,
        mill_id: dto.mill_id,
        branch_code: branchCode,
        name: dto.name.trim(),
        branch_type: dto.branch_type.trim().toUpperCase(),
        address: dto.address || '',
        phone: dto.phone || null,
        email: dto.email || null,
        manager_name: dto.manager_name || null,
        status: 'ACTIVE',
        submitted_by: userId,
      }),
    );
  }

  // ==================== 3. Full Mill Profile ====================

  async getMillProfile(companyId: string, millId: string) {
    const mill = await this.millRepo.findOne({ where: { id: millId, company_id: companyId } });
    if (!mill) throw new NotFoundException('Mill not found in company scope');

    const [
      capacities,
      infrastructure,
      schedules,
      departments,
      assignments,
      businessConfig,
      shutdowns,
      statusHistory,
      branches,
    ] = await Promise.all([
      this.capacityRepo.find({ where: { mill_id: millId, company_id: companyId } }),
      this.infraRepo.find({ where: { mill_id: millId, company_id: companyId } }),
      this.scheduleRepo.find({ where: { mill_id: millId, company_id: companyId } }),
      this.deptRepo.find({ where: { mill_id: millId, company_id: companyId }, order: { name: 'ASC' } }),
      this.assignmentRepo.find({ where: { mill_id: millId, company_id: companyId }, order: { start_date: 'DESC' } }),
      this.configRepo.findOne({ where: { mill_id: millId, company_id: companyId } }),
      this.shutdownRepo.find({ where: { mill_id: millId, company_id: companyId }, order: { created_at: 'DESC' } }),
      this.statusHistoryRepo.find({ where: { mill_id: millId, company_id: companyId }, order: { changed_at: 'DESC' } }),
      this.branchRepo.find({ where: { mill_id: millId } }),
    ]);

    return {
      mill,
      branches,
      capacities,
      infrastructure,
      schedules,
      departments,
      employee_assignments: assignments,
      business_config: businessConfig,
      shutdowns,
      status_history: statusHistory,
    };
  }

  // ==================== 4. Capacity, Infrastructure, Schedules, Config, Departments ====================

  async addCapacity(companyId: string, millId: string, dto: CreateMillCapacityDto, userId: string) {
    const mill = await this.millRepo.findOne({ where: { id: millId, company_id: companyId } });
    if (!mill) throw new NotFoundException('Mill not found in company scope');
    return this.capacityRepo.save(
      this.capacityRepo.create({
        company_id: companyId,
        mill_id: millId,
        category: dto.category,
        capacity_value: Number(dto.capacity_value).toFixed(2),
        unit: dto.unit,
        time_basis: dto.time_basis,
        notes: dto.notes || null,
        updated_by: userId,
      }),
    );
  }

  async addInfrastructure(companyId: string, millId: string, dto: CreateMillInfrastructureDto) {
    const mill = await this.millRepo.findOne({ where: { id: millId, company_id: companyId } });
    if (!mill) throw new NotFoundException('Mill not found in company scope');
    return this.infraRepo.save(
      this.infraRepo.create({
        company_id: companyId,
        mill_id: millId,
        category: dto.category,
        name: dto.name.trim(),
        specification: dto.specification || null,
        status: 'OPERATIONAL',
      }),
    );
  }

  async addOperatingSchedule(companyId: string, millId: string, dto: CreateMillScheduleDto) {
    const mill = await this.millRepo.findOne({ where: { id: millId, company_id: companyId } });
    if (!mill) throw new NotFoundException('Mill not found in company scope');
    return this.scheduleRepo.save(
      this.scheduleRepo.create({
        company_id: companyId,
        mill_id: millId,
        schedule_type: dto.schedule_type,
        name: dto.name.trim(),
        operating_days: dto.operating_days || null,
        start_time: dto.start_time || null,
        end_time: dto.end_time || null,
        effective_from: dto.effective_from || null,
        effective_to: dto.effective_to || null,
        is_active: true,
      }),
    );
  }

  async seedMillDepartments(companyId: string, millId: string) {
    const mill = await this.millRepo.findOne({ where: { id: millId, company_id: companyId } });
    if (!mill) throw new NotFoundException('Mill not found in company scope');
    for (const d of SUGGESTED_MILL_DEPARTMENTS) {
      const exists = await this.deptRepo.findOne({
        where: { mill_id: millId, department_code: d.code },
      });
      if (!exists) {
        await this.deptRepo.save(
          this.deptRepo.create({
            company_id: companyId,
            mill_id: millId,
            department_code: d.code,
            name: d.name,
            is_active: true,
          }),
        );
      }
    }
    return this.deptRepo.find({ where: { mill_id: millId, company_id: companyId }, order: { name: 'ASC' } });
  }

  async addMillDepartment(companyId: string, millId: string, dto: CreateMillDepartmentDto) {
    const code = dto.department_code.trim().toUpperCase();
    const dup = await this.deptRepo.findOne({ where: { mill_id: millId, department_code: code } });
    if (dup) throw new ConflictException(`Department code '${code}' already exists in this mill`);
    return this.deptRepo.save(
      this.deptRepo.create({
        company_id: companyId,
        mill_id: millId,
        department_code: code,
        name: dto.name.trim(),
        head_name: dto.head_name || null,
        is_active: true,
      }),
    );
  }

  async upsertBusinessConfig(
    companyId: string,
    millId: string,
    dto: UpsertMillBusinessConfigDto,
    userId: string,
  ) {
    let cfg = await this.configRepo.findOne({ where: { mill_id: millId, company_id: companyId } });
    if (!cfg) cfg = this.configRepo.create({ company_id: companyId, mill_id: millId });
    if (dto.default_yield_benchmark_pct !== undefined) {
      cfg.default_yield_benchmark_pct = Number(dto.default_yield_benchmark_pct).toFixed(2);
    }
    if (dto.allow_customer_milling !== undefined) cfg.allow_customer_milling = dto.allow_customer_milling;
    if (dto.allow_inter_mill_transfers !== undefined) {
      cfg.allow_inter_mill_transfers = dto.allow_inter_mill_transfers;
    }
    if (dto.default_shift_hours !== undefined) {
      cfg.default_shift_hours = Number(dto.default_shift_hours).toFixed(2);
    }
    if (dto.notes !== undefined) cfg.notes = dto.notes;
    cfg.updated_by = userId;
    return this.configRepo.save(cfg);
  }

  // ==================== 5. Employee Location Assignments ====================

  async createLocationAssignment(
    companyId: string,
    dto: CreateEmployeeLocationAssignmentDto,
    userId: string,
  ) {
    if (!dto.mill_id && !dto.branch_id) {
      throw new BadRequestException('Either mill_id or branch_id is required for workplace assignment');
    }
    if (dto.assignment_type === 'TEMPORARY' && !dto.end_date) {
      throw new BadRequestException('Temporary assignments must specify an end_date');
    }
    if (dto.end_date && dto.end_date < dto.start_date) {
      throw new BadRequestException('Assignment end_date cannot be earlier than start_date');
    }

    return this.assignmentRepo.save(
      this.assignmentRepo.create({
        company_id: companyId,
        employee_id: dto.employee_id,
        mill_id: dto.mill_id || null,
        branch_id: dto.branch_id || null,
        assignment_type: dto.assignment_type,
        start_date: dto.start_date,
        end_date: dto.end_date || null,
        reporting_manager_name: dto.reporting_manager_name || null,
        is_active: true,
        notes: dto.notes || null,
        created_by: userId,
      }),
    );
  }

  // ==================== 6. Shutdown & Reopening ====================

  async recordShutdown(companyId: string, millId: string, dto: RecordShutdownDto, userId: string) {
    const mill = await this.millRepo.findOne({ where: { id: millId, company_id: companyId } });
    if (!mill) throw new NotFoundException('Mill not found in company scope');
    if (mill.status.toUpperCase() === 'PERMANENTLY_CLOSED') {
      throw new BadRequestException('Mill is already PERMANENTLY_CLOSED');
    }

    const prev = mill.status;
    mill.status = dto.shutdown_type;
    await this.millRepo.save(mill);

    const record = await this.shutdownRepo.save(
      this.shutdownRepo.create({
        company_id: companyId,
        mill_id: millId,
        shutdown_type: dto.shutdown_type,
        reason: dto.reason,
        start_date: dto.start_date,
        planned_reopen_date: dto.planned_reopen_date || null,
        responsible_person: dto.responsible_person,
        status: 'OPEN',
        approved_by: userId,
        created_by: userId,
      }),
    );

    await this.statusHistoryRepo.save(
      this.statusHistoryRepo.create({
        company_id: companyId,
        mill_id: millId,
        previous_status: prev,
        new_status: dto.shutdown_type,
        reason: dto.reason,
        changed_by: userId,
      }),
    );

    await this.auditService.logAction({
      user_id: userId,
      action: 'mill_shutdown',
      entity_type: 'Mill',
      entity_id: millId,
      old_values: { status: prev },
      new_values: { status: dto.shutdown_type, shutdown_id: record.id },
      reason: dto.reason,
    });

    return { mill, shutdown: record };
  }

  async reopenMill(companyId: string, millId: string, reason: string, userId: string) {
    const mill = await this.millRepo.findOne({ where: { id: millId, company_id: companyId } });
    if (!mill) throw new NotFoundException('Mill not found in company scope');
    if (mill.status.toUpperCase() === 'PERMANENTLY_CLOSED') {
      throw new BadRequestException('A PERMANENTLY_CLOSED mill cannot be reopened');
    }

    const prev = mill.status;
    mill.status = 'ACTIVE';
    await this.millRepo.save(mill);

    const openShutdown = await this.shutdownRepo.findOne({
      where: { mill_id: millId, company_id: companyId, status: 'OPEN' },
      order: { created_at: 'DESC' },
    });
    if (openShutdown) {
      openShutdown.status = 'REOPENED';
      openShutdown.actual_reopen_date = new Date().toISOString().slice(0, 10);
      openShutdown.reopened_by = userId;
      await this.shutdownRepo.save(openShutdown);
    }

    await this.statusHistoryRepo.save(
      this.statusHistoryRepo.create({
        company_id: companyId,
        mill_id: millId,
        previous_status: prev,
        new_status: 'ACTIVE',
        reason,
        changed_by: userId,
      }),
    );

    return mill;
  }

  // ==================== 7. Inter-Mill & Branch Transfers (No Duplicate Stock) ====================

  async createTransfer(companyId: string, dto: CreateInterMillTransferDto, userId: string) {
    const sourceMill = await this.millRepo.findOne({
      where: { id: dto.source_mill_id, company_id: companyId },
    });
    if (!sourceMill) {
      throw new ForbiddenException('Source mill does not belong to your authorized company');
    }

    if (dto.transfer_type === 'INTER_MILL') {
      if (!dto.dest_mill_id) throw new BadRequestException('dest_mill_id is required for INTER_MILL transfer');
      if (dto.dest_mill_id === dto.source_mill_id) {
        throw new BadRequestException('Source and destination mills must be different');
      }
      const destMill = await this.millRepo.findOne({
        where: { id: dto.dest_mill_id, company_id: companyId },
      });
      if (!destMill) {
        throw new ForbiddenException('Destination mill must belong to the same legal company');
      }
    }

    const count = await this.transferRepo.count({ where: { company_id: companyId } });
    const code = `TRF-${String(count + 1).padStart(5, '0')}`;

    return this.transferRepo.save(
      this.transferRepo.create({
        company_id: companyId,
        transfer_code: code,
        transfer_type: dto.transfer_type,
        source_mill_id: dto.source_mill_id,
        dest_mill_id: dto.dest_mill_id || null,
        dest_branch_id: dto.dest_branch_id || null,
        item_description: dto.item_description.trim(),
        ownership_type: dto.ownership_type || 'COMPANY_OWNED',
        quantity_kg: Number(dto.quantity_kg).toFixed(2),
        status: 'PENDING_APPROVAL',
        created_by: userId,
        notes: dto.notes || null,
      }),
    );
  }

  async approveTransfer(companyId: string, transferId: string, approverUserId: string) {
    const trf = await this.transferRepo.findOne({ where: { id: transferId, company_id: companyId } });
    if (!trf) throw new NotFoundException('Transfer not found');
    if (trf.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Transfer is already ${trf.status}`);
    }
    if (trf.created_by === approverUserId) {
      throw new ForbiddenException('Segregation of duties violation: creator cannot self-approve transfer');
    }
    trf.status = 'IN_TRANSIT';
    trf.approved_by = approverUserId;
    return this.transferRepo.save(trf);
  }

  async receiveTransfer(
    companyId: string,
    transferId: string,
    dto: ReceiveTransferDto,
    receiverUserId: string,
  ) {
    const trf = await this.transferRepo.findOne({ where: { id: transferId, company_id: companyId } });
    if (!trf) throw new NotFoundException('Transfer not found');
    if (trf.status !== 'IN_TRANSIT') {
      throw new BadRequestException(`Only IN_TRANSIT transfers can be received (current: ${trf.status})`);
    }

    const dispatched = Number(trf.quantity_kg);
    const received = Number(dto.received_kg);
    const discrepancy = Number((dispatched - received).toFixed(2));

    trf.received_kg = received.toFixed(2);
    trf.discrepancy_kg = discrepancy.toFixed(2);
    trf.status = Math.abs(discrepancy) > 0.01 ? 'DISCREPANCY_FLAGGED' : 'RECEIVED';
    trf.received_by = receiverUserId;
    if (dto.notes) trf.notes = dto.notes;
    return this.transferRepo.save(trf);
  }
}
