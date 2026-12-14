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
import { BranchEntity, WarehouseEntity } from './entities/company.entity.js';
import {
  WarehouseAuditEntity,
  WarehouseBinEntity,
  WarehouseTransferEntity,
  WarehouseZoneEntity,
} from './entities/warehouse-location.entity.js';
import {
  CreateWarehouseBinDto,
  CreateWarehouseTransferDto,
  CreateWarehouseZoneDto,
  RecordWarehouseAuditDto,
  RegisterM03WarehouseDto,
} from './dto/warehouse-location.dto.js';

@Injectable()
export class WarehouseLocationService {
  constructor(
    private readonly auditService: AuditService,
    @InjectRepository(BranchEntity)
    private readonly branchRepo: Repository<BranchEntity>,
    @InjectRepository(WarehouseEntity)
    private readonly warehouseRepo: Repository<WarehouseEntity>,
    @InjectRepository(WarehouseZoneEntity)
    private readonly zoneRepo: Repository<WarehouseZoneEntity>,
    @InjectRepository(WarehouseBinEntity)
    private readonly binRepo: Repository<WarehouseBinEntity>,
    @InjectRepository(WarehouseTransferEntity)
    private readonly transferRepo: Repository<WarehouseTransferEntity>,
    @InjectRepository(WarehouseAuditEntity)
    private readonly auditRepo: Repository<WarehouseAuditEntity>,
  ) {}

  async getDashboard(companyId: string) {
    const [warehouses, zones, bins, transfers, audits] = await Promise.all([
      this.warehouseRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
      this.zoneRepo.find({ where: { company_id: companyId } }),
      this.binRepo.find({ where: { company_id: companyId } }),
      this.transferRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
      this.auditRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
    ]);

    const totalCap = warehouses.reduce((s, w) => s + Number(w.capacity_kg || 0), 0);
    const totalUsed = warehouses.reduce((s, w) => s + Number(w.current_utilized_kg || 0), 0);

    return {
      summary: {
        total_warehouses: warehouses.length,
        total_zones: zones.length,
        total_bins: bins.length,
        quarantine_zones: zones.filter((z) => z.is_quarantine).length,
        total_capacity_kg: Number(totalCap.toFixed(2)),
        total_utilized_kg: Number(totalUsed.toFixed(2)),
        utilization_pct: totalCap > 0 ? Number(((totalUsed / totalCap) * 100).toFixed(2)) : 0,
        pending_transfers: transfers.filter((t) => t.status === 'PENDING_APPROVAL').length,
      },
      warehouses,
      transfers,
      audits,
    };
  }

  async registerWarehouse(companyId: string, dto: RegisterM03WarehouseDto): Promise<WarehouseEntity> {
    const branch = await this.branchRepo.findOne({ where: { id: dto.branch_id } });
    if (!branch) throw new NotFoundException('Parent branch not found');

    const count = await this.warehouseRepo.count({ where: { company_id: companyId } });
    const code = (dto.warehouse_code || `WH-${String(count + 1).padStart(5, '0')}`)
      .trim()
      .toUpperCase();

    const dup = await this.warehouseRepo.findOne({
      where: { company_id: companyId, warehouse_code: code },
    });
    if (dup) throw new ConflictException(`Warehouse code '${code}' already exists`);

    return this.warehouseRepo.save(
      this.warehouseRepo.create({
        company_id: companyId,
        mill_id: branch.mill_id,
        branch_id: branch.id,
        warehouse_code: code,
        name: dto.name.trim(),
        warehouse_type: dto.warehouse_type,
        capacity_kg: dto.capacity_kg,
        current_utilized_kg: '0.00',
        ownership_policy: dto.ownership_policy || 'SEGREGATED',
        address: dto.address || branch.address || '',
        manager_name: dto.manager_name || null,
        status: 'ACTIVE',
      }),
    );
  }

  async getWarehouseProfile(companyId: string, warehouseId: string) {
    const warehouse = await this.warehouseRepo.findOne({
      where: { id: warehouseId, company_id: companyId },
    });
    if (!warehouse) throw new NotFoundException('Warehouse not found in company scope');

    const [zones, bins, audits] = await Promise.all([
      this.zoneRepo.find({ where: { warehouse_id: warehouseId, company_id: companyId } }),
      this.binRepo.find({ where: { warehouse_id: warehouseId, company_id: companyId } }),
      this.auditRepo.find({
        where: { warehouse_id: warehouseId, company_id: companyId },
        order: { audit_date: 'DESC' },
      }),
    ]);

    return { warehouse, zones, bins, audits };
  }

  async createZone(companyId: string, warehouseId: string, dto: CreateWarehouseZoneDto) {
    const wh = await this.warehouseRepo.findOne({ where: { id: warehouseId, company_id: companyId } });
    if (!wh) throw new NotFoundException('Warehouse not found');

    const code = dto.zone_code.trim().toUpperCase();
    const dup = await this.zoneRepo.findOne({ where: { warehouse_id: warehouseId, zone_code: code } });
    if (dup) throw new ConflictException(`Zone code '${code}' already exists in this warehouse`);

    return this.zoneRepo.save(
      this.zoneRepo.create({
        company_id: companyId,
        warehouse_id: warehouseId,
        zone_code: code,
        name: dto.name.trim(),
        zone_type: dto.zone_type,
        ownership_restriction: dto.ownership_restriction || 'ANY',
        capacity_kg: Number(dto.capacity_kg).toFixed(2),
        is_quarantine: Boolean(dto.is_quarantine || dto.zone_type === 'QUARANTINE'),
        status: 'ACTIVE',
      }),
    );
  }

  async createBin(companyId: string, warehouseId: string, dto: CreateWarehouseBinDto) {
    const zone = await this.zoneRepo.findOne({
      where: { id: dto.zone_id, warehouse_id: warehouseId, company_id: companyId },
    });
    if (!zone) throw new NotFoundException('Warehouse zone not found');

    const code = dto.bin_code.trim().toUpperCase();
    const dup = await this.binRepo.findOne({ where: { warehouse_id: warehouseId, bin_code: code } });
    if (dup) throw new ConflictException(`Bin code '${code}' already exists in this warehouse`);

    return this.binRepo.save(
      this.binRepo.create({
        company_id: companyId,
        warehouse_id: warehouseId,
        zone_id: zone.id,
        bin_code: code,
        label: dto.label.trim(),
        capacity_kg: Number(dto.capacity_kg).toFixed(2),
        occupied_kg: '0.00',
        status: zone.is_quarantine ? 'QUARANTINED' : 'AVAILABLE',
      }),
    );
  }

  async createTransfer(companyId: string, dto: CreateWarehouseTransferDto, userId: string) {
    if (dto.source_warehouse_id === dto.dest_warehouse_id && dto.source_bin_id === dto.dest_bin_id) {
      throw new BadRequestException('Source and destination locations must be different');
    }

    const [srcWh, destWh] = await Promise.all([
      this.warehouseRepo.findOne({ where: { id: dto.source_warehouse_id, company_id: companyId } }),
      this.warehouseRepo.findOne({ where: { id: dto.dest_warehouse_id, company_id: companyId } }),
    ]);
    if (!srcWh || !destWh) {
      throw new ForbiddenException('Source and destination warehouses must belong to your company');
    }

    // Ownership segregation enforcement (never mix customer-owned into company-only warehouse/zone!)
    if (destWh.ownership_policy === 'COMPANY_ONLY' && dto.ownership_type === 'CUSTOMER_OWNED') {
      throw new BadRequestException(
        'Ownership policy violation: cannot transfer CUSTOMER_OWNED stock into a COMPANY_ONLY warehouse',
      );
    }
    if (destWh.ownership_policy === 'CUSTOMER_ONLY' && dto.ownership_type === 'COMPANY_OWNED') {
      throw new BadRequestException(
        'Ownership policy violation: cannot transfer COMPANY_OWNED stock into a CUSTOMER_ONLY warehouse',
      );
    }

    if (dto.dest_bin_id) {
      const destBin = await this.binRepo.findOne({
        where: { id: dto.dest_bin_id, warehouse_id: destWh.id, company_id: companyId },
      });
      if (!destBin) throw new NotFoundException('Destination bin not found');
      const destZone = await this.zoneRepo.findOne({ where: { id: destBin.zone_id } });
      if (
        destZone?.ownership_restriction === 'COMPANY_OWNED_ONLY' &&
        dto.ownership_type === 'CUSTOMER_OWNED'
      ) {
        throw new BadRequestException(
          'Ownership violation: destination zone is restricted to COMPANY_OWNED stock only',
        );
      }
      if (
        destZone?.ownership_restriction === 'CUSTOMER_OWNED_ONLY' &&
        dto.ownership_type === 'COMPANY_OWNED'
      ) {
        throw new BadRequestException(
          'Ownership violation: destination zone is restricted to CUSTOMER_OWNED stock only',
        );
      }
    }

    const count = await this.transferRepo.count({ where: { company_id: companyId } });
    const code = `WTR-${String(count + 1).padStart(5, '0')}`;

    return this.transferRepo.save(
      this.transferRepo.create({
        company_id: companyId,
        transfer_code: code,
        source_warehouse_id: srcWh.id,
        dest_warehouse_id: destWh.id,
        source_bin_id: dto.source_bin_id || null,
        dest_bin_id: dto.dest_bin_id || null,
        item_description: dto.item_description.trim(),
        ownership_type: dto.ownership_type,
        quantity_kg: Number(dto.quantity_kg).toFixed(2),
        status: 'PENDING_APPROVAL',
        created_by: userId,
        notes: dto.notes || null,
      }),
    );
  }

  async approveTransfer(companyId: string, transferId: string, approverUserId: string) {
    const trf = await this.transferRepo.findOne({ where: { id: transferId, company_id: companyId } });
    if (!trf) throw new NotFoundException('Warehouse transfer not found');
    if (trf.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Transfer is already ${trf.status}`);
    }
    if (trf.created_by === approverUserId) {
      throw new ForbiddenException('Segregation of duties violation: creator cannot self-approve warehouse transfer');
    }

    trf.status = 'COMPLETED';
    trf.approved_by = approverUserId;
    trf.completed_at = new Date();
    const saved = await this.transferRepo.save(trf);

    await this.auditService.logAction({
      user_id: approverUserId,
      action: 'warehouse_transfer_approve',
      entity_type: 'WarehouseTransfer',
      entity_id: saved.id,
      new_values: {
        transfer_code: saved.transfer_code,
        quantity_kg: saved.quantity_kg,
        ownership_type: saved.ownership_type,
      },
      reason: 'Warehouse transfer approved',
    });

    return saved;
  }

  async recordAudit(
    companyId: string,
    warehouseId: string,
    dto: RecordWarehouseAuditDto,
    userId: string,
  ) {
    const wh = await this.warehouseRepo.findOne({ where: { id: warehouseId, company_id: companyId } });
    if (!wh) throw new NotFoundException('Warehouse not found');

    const book = Number(dto.book_quantity_kg);
    const phys = Number(dto.physical_quantity_kg);
    const variance = Number((phys - book).toFixed(2));
    const status = Math.abs(variance) > 0.01 ? 'VARIANCE_FLAGGED' : 'PASSED';

    const count = await this.auditRepo.count({ where: { company_id: companyId } });
    const code = `WHA-${String(count + 1).padStart(5, '0')}`;

    const saved = await this.auditRepo.save(
      this.auditRepo.create({
        company_id: companyId,
        warehouse_id: warehouseId,
        audit_code: code,
        audit_date: dto.audit_date,
        book_quantity_kg: book.toFixed(2),
        physical_quantity_kg: phys.toFixed(2),
        variance_kg: variance.toFixed(2),
        status,
        findings: dto.findings || null,
        audited_by: userId,
      }),
    );

    await this.auditService.logAction({
      user_id: userId,
      action: 'warehouse_audit',
      entity_type: 'WarehouseAudit',
      entity_id: saved.id,
      new_values: { audit_code: code, variance_kg: saved.variance_kg, status },
      reason: dto.findings || 'Physical warehouse cycle count recorded',
    });

    return saved;
  }
}
