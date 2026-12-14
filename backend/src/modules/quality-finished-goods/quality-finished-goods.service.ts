import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { DataSource, EntityManager, Repository } from 'typeorm';
import {
  BatchStatus,
  OutputType,
  OwnershipType,
  ProductionBatchEntity,
  ProductionOutputEntity,
} from '../inventory-production/entities/inventory-production.entity.js';
import { AuditService } from '../audit/audit.service.js';
import {
  CreateFinishedGoodsLotDto,
  CreatePackagingRunDto,
  RecordQualityInspectionDto,
} from './dto/quality-finished-goods.dto.js';
import {
  FinishedGoodsLotEntity,
  FinishedGoodsMovementDirection,
  FinishedGoodsMovementType,
  FinishedGoodsStatus,
  FinishedGoodsStockMovementEntity,
  PackagingRunEntity,
  QualityInspectionDecision,
  QualityInspectionEntity,
} from './entities/quality-finished-goods.entity.js';

const MAX_QUANTITY_UNITS = 999_999_999_999;

function quantityUnits(value: number, fieldName: string): number {
  if (!Number.isFinite(value)) {
    throw new BadRequestException(`${fieldName} must be a finite quantity`);
  }
  const units = Math.round(value * 100);
  if (
    !Number.isSafeInteger(units) ||
    Math.abs(value * 100 - units) > 0.000001 ||
    units <= 0 ||
    units > MAX_QUANTITY_UNITS
  ) {
    throw new BadRequestException(
      `${fieldName} must be a positive quantity with at most two decimal places`,
    );
  }
  return units;
}

function storedQuantityUnits(value: string): number {
  return Math.round(Number(value) * 100);
}

function decimalQuantity(units: number): string {
  return (units / 100).toFixed(2);
}

function generatedLotNumber(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `FG-${date}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

function generatedBarcode(): string {
  return `FG${randomUUID().replace(/-/g, '').toUpperCase()}`;
}

@Injectable()
export class QualityFinishedGoodsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(FinishedGoodsLotEntity)
    private readonly lotRepo: Repository<FinishedGoodsLotEntity>,
    @InjectRepository(PackagingRunEntity)
    private readonly packagingRunRepo: Repository<PackagingRunEntity>,
    private readonly auditService: AuditService,
  ) {}

  async createFinishedGoodsLot(
    dto: CreateFinishedGoodsLotDto,
    companyId: string,
    userId: string,
  ): Promise<FinishedGoodsLotEntity> {
    const requestedUnits = quantityUnits(dto.quantity_kg, 'quantity_kg');

    const lot = await this.dataSource.transaction(async (manager) => {
      const output = await manager.findOne(ProductionOutputEntity, {
        where: { id: dto.source_production_output_id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!output) {
        throw new NotFoundException('Production output not found');
      }

      const batch = await manager.findOne(ProductionBatchEntity, {
        where: {
          id: output.production_batch_id,
          company_id: companyId,
        },
        lock: { mode: 'pessimistic_write' },
      });
      if (!batch) {
        throw new NotFoundException('Production output not found');
      }
      if (batch.status !== BatchStatus.COMPLETED) {
        throw new BadRequestException(
          'Finished-goods lots can only be created from completed production batches',
        );
      }
      if (
        output.output_type !== OutputType.WHOLE_RICE &&
        output.output_type !== OutputType.BROKEN_RICE
      ) {
        throw new BadRequestException(
          'Finished-rice lots can only be created from whole-rice or broken-rice outputs',
        );
      }

      const expectedOwnership =
        batch.ownership_type === OwnershipType.CUSTOMER_OWNED_PADDY
          ? OwnershipType.CUSTOMER_OWNED_RICE
          : OwnershipType.COMPANY_OWNED_RICE;
      if (output.ownership_type !== expectedOwnership) {
        throw new BadRequestException(
          'Production output ownership does not match its production batch',
        );
      }

      const allocation = await manager
        .createQueryBuilder(FinishedGoodsLotEntity, 'lot')
        .select(
          'COALESCE(SUM(lot.original_quantity_kg), 0)',
          'allocated_quantity_kg',
        )
        .where('lot.source_production_output_id = :outputId', {
          outputId: output.id,
        })
        .andWhere('lot.company_id = :companyId', { companyId })
        .andWhere('lot.source_finished_goods_lot_id IS NULL')
        .getRawOne<{ allocated_quantity_kg: string | null }>();

      const outputUnits = storedQuantityUnits(output.quantity_kg);
      const allocatedUnits = storedQuantityUnits(
        allocation?.allocated_quantity_kg ?? '0',
      );
      if (requestedUnits > outputUnits - allocatedUnits) {
        throw new BadRequestException(
          `Finished-goods allocation exceeds the unallocated production output (${decimalQuantity(
            Math.max(0, outputUnits - allocatedUnits),
          )} kg available)`,
        );
      }

      const savedLot = await manager.save(
        FinishedGoodsLotEntity,
        manager.create(FinishedGoodsLotEntity, {
          lot_number: generatedLotNumber(),
          barcode: generatedBarcode(),
          company_id: companyId,
          mill_id: batch.mill_id,
          source_production_output_id: output.id,
          source_finished_goods_lot_id: null,
          packaging_run_id: null,
          ownership_type: output.ownership_type,
          owner_reference:
            output.ownership_type === OwnershipType.CUSTOMER_OWNED_RICE
              ? batch.customer_job_ref
              : null,
          warehouse_name: output.target_warehouse,
          product_sku: dto.product_sku ?? null,
          brand_name: dto.brand_name ?? null,
          original_quantity_kg: decimalQuantity(requestedUnits),
          current_quantity_kg: decimalQuantity(requestedUnits),
          quality_grade: output.quality_grade,
          status: FinishedGoodsStatus.QUARANTINE,
          package_count: null,
          package_size_kg: null,
          created_by: userId,
          notes: dto.notes ?? null,
        }),
      );

      await this.createMovement(manager, savedLot, {
        movement_type: FinishedGoodsMovementType.PRODUCTION_OUTPUT,
        direction: FinishedGoodsMovementDirection.IN,
        quantity_kg: decimalQuantity(requestedUnits),
        balance_after_kg: decimalQuantity(requestedUnits),
        from_location: 'PRODUCTION_OUTPUT',
        to_location: `QUARANTINE:${savedLot.warehouse_name}`,
        source_transaction: output.id,
        notes: 'Finished-goods lot created in quality quarantine',
        userId,
      });

      return savedLot;
    });

    await this.auditService.logAction({
      user_id: userId,
      action: 'CREATE_FINISHED_GOODS_LOT',
      entity_type: 'FinishedGoodsLot',
      entity_id: lot.id,
      new_values: {
        source_production_output_id: lot.source_production_output_id,
        ownership_type: lot.ownership_type,
        quantity_kg: lot.original_quantity_kg,
        status: lot.status,
        barcode: lot.barcode,
      },
    });
    return lot;
  }

  async recordInspectionDecision(
    lotId: string,
    dto: RecordQualityInspectionDto,
    companyId: string,
    userId: string,
  ): Promise<QualityInspectionEntity> {
    const reason = dto.reason.trim();
    if (!reason) {
      throw new BadRequestException('An inspection decision reason is required');
    }

    const inspection = await this.dataSource.transaction(async (manager) => {
      const lot = await manager.findOne(FinishedGoodsLotEntity, {
        where: { id: lotId, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!lot) {
        throw new NotFoundException('Finished-goods lot not found');
      }
      if (lot.status !== FinishedGoodsStatus.QUARANTINE) {
        throw new BadRequestException(
          'A quality inspection decision can only be recorded for a quarantined lot',
        );
      }

      const nextStatus = this.statusForDecision(dto.decision);
      lot.status = nextStatus;
      await manager.save(FinishedGoodsLotEntity, lot);

      const savedInspection = await manager.save(
        QualityInspectionEntity,
        manager.create(QualityInspectionEntity, {
          finished_goods_lot_id: lot.id,
          company_id: companyId,
          decision: dto.decision,
          measurements: dto.measurements ?? null,
          reason,
          inspected_by: userId,
          inspected_at: new Date(),
        }),
      );

      await this.createMovement(manager, lot, {
        movement_type: FinishedGoodsMovementType.INSPECTION_DISPOSITION,
        direction: FinishedGoodsMovementDirection.TRANSFER,
        quantity_kg: lot.current_quantity_kg,
        balance_after_kg: lot.current_quantity_kg,
        from_location: `QUARANTINE:${lot.warehouse_name}`,
        to_location: `${nextStatus}:${lot.warehouse_name}`,
        source_transaction: savedInspection.id,
        notes: reason,
        userId,
      });

      return savedInspection;
    });

    await this.auditService.logAction({
      user_id: userId,
      action: `QUALITY_INSPECTION_${dto.decision}`,
      entity_type: 'QualityInspection',
      entity_id: inspection.id,
      reason,
      new_values: {
        finished_goods_lot_id: lotId,
        decision: dto.decision,
        measurements: dto.measurements ?? null,
      },
    });
    return inspection;
  }

  async createPackagingRun(
    dto: CreatePackagingRunDto,
    companyId: string,
    userId: string,
  ): Promise<{
    packaging_run: PackagingRunEntity;
    finished_goods_lot: FinishedGoodsLotEntity;
  }> {
    const packageSizeUnits = quantityUnits(dto.package_size_kg, 'package_size_kg');
    if (!Number.isSafeInteger(dto.package_count) || dto.package_count < 1) {
      throw new BadRequestException('package_count must be a positive integer');
    }
    const totalUnits = packageSizeUnits * dto.package_count;
    if (!Number.isSafeInteger(totalUnits) || totalUnits > MAX_QUANTITY_UNITS) {
      throw new BadRequestException('Packaging run quantity exceeds the supported range');
    }

    const result = await this.dataSource.transaction(async (manager) => {
      const sourceLot = await manager.findOne(FinishedGoodsLotEntity, {
        where: { id: dto.source_finished_goods_lot_id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!sourceLot) {
        throw new NotFoundException('Finished-goods lot not found');
      }
      if (sourceLot.status !== FinishedGoodsStatus.RELEASED) {
        throw new BadRequestException(
          'Only released finished-goods stock can be packaged',
        );
      }

      const availableUnits = storedQuantityUnits(sourceLot.current_quantity_kg);
      if (totalUnits > availableUnits) {
        throw new BadRequestException(
          `Insufficient released stock: ${decimalQuantity(
            availableUnits,
          )} kg available, ${decimalQuantity(totalUnits)} kg requested`,
        );
      }

      const remainingUnits = availableUnits - totalUnits;
      sourceLot.current_quantity_kg = decimalQuantity(remainingUnits);
      await manager.save(FinishedGoodsLotEntity, sourceLot);

      let packagingRun = await manager.save(
        PackagingRunEntity,
        manager.create(PackagingRunEntity, {
          company_id: companyId,
          mill_id: sourceLot.mill_id,
          source_finished_goods_lot_id: sourceLot.id,
          output_finished_goods_lot_id: null,
          ownership_type: sourceLot.ownership_type,
          owner_reference: sourceLot.owner_reference,
          product_sku: dto.product_sku ?? sourceLot.product_sku,
          brand_name: dto.brand_name ?? sourceLot.brand_name,
          packaging_material: dto.packaging_material ?? null,
          package_count: dto.package_count,
          package_size_kg: decimalQuantity(packageSizeUnits),
          total_quantity_kg: decimalQuantity(totalUnits),
          created_by: userId,
          notes: dto.notes ?? null,
        }),
      );

      const packagedLot = await manager.save(
        FinishedGoodsLotEntity,
        manager.create(FinishedGoodsLotEntity, {
          lot_number: generatedLotNumber(),
          barcode: generatedBarcode(),
          company_id: sourceLot.company_id,
          mill_id: sourceLot.mill_id,
          source_production_output_id: sourceLot.source_production_output_id,
          source_finished_goods_lot_id: sourceLot.id,
          packaging_run_id: packagingRun.id,
          ownership_type: sourceLot.ownership_type,
          owner_reference: sourceLot.owner_reference,
          warehouse_name: sourceLot.warehouse_name,
          product_sku: packagingRun.product_sku,
          brand_name: packagingRun.brand_name,
          original_quantity_kg: decimalQuantity(totalUnits),
          current_quantity_kg: decimalQuantity(totalUnits),
          quality_grade: sourceLot.quality_grade,
          status: FinishedGoodsStatus.RELEASED,
          package_count: dto.package_count,
          package_size_kg: decimalQuantity(packageSizeUnits),
          created_by: userId,
          notes: dto.notes ?? null,
        }),
      );

      packagingRun.output_finished_goods_lot_id = packagedLot.id;
      packagingRun = await manager.save(PackagingRunEntity, packagingRun);

      const transactionRef = `PACK-${packagingRun.id}`;
      await this.createMovement(manager, sourceLot, {
        movement_type: FinishedGoodsMovementType.PACKAGING_INPUT,
        direction: FinishedGoodsMovementDirection.OUT,
        quantity_kg: decimalQuantity(totalUnits),
        balance_after_kg: decimalQuantity(remainingUnits),
        from_location: sourceLot.warehouse_name,
        to_location: 'PACKAGING',
        source_transaction: transactionRef,
        relatedLotId: packagedLot.id,
        notes: 'Released stock consumed by packaging run',
        userId,
      });
      await this.createMovement(manager, packagedLot, {
        movement_type: FinishedGoodsMovementType.PACKAGING_OUTPUT,
        direction: FinishedGoodsMovementDirection.IN,
        quantity_kg: decimalQuantity(totalUnits),
        balance_after_kg: decimalQuantity(totalUnits),
        from_location: 'PACKAGING',
        to_location: packagedLot.warehouse_name,
        source_transaction: transactionRef,
        relatedLotId: sourceLot.id,
        notes: 'Packaged finished goods received',
        userId,
      });

      return { packaging_run: packagingRun, finished_goods_lot: packagedLot };
    });

    await this.auditService.logAction({
      user_id: userId,
      action: 'CREATE_PACKAGING_RUN',
      entity_type: 'PackagingRun',
      entity_id: result.packaging_run.id,
      new_values: {
        source_finished_goods_lot_id:
          result.packaging_run.source_finished_goods_lot_id,
        output_finished_goods_lot_id:
          result.packaging_run.output_finished_goods_lot_id,
        ownership_type: result.packaging_run.ownership_type,
        total_quantity_kg: result.packaging_run.total_quantity_kg,
        output_barcode: result.finished_goods_lot.barcode,
      },
    });
    return result;
  }

  async listFinishedGoodsLots(
    companyId: string,
    filters: {
      page?: number;
      limit?: number;
      mill_id?: string;
      status?: FinishedGoodsStatus;
    },
  ) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const qb = this.lotRepo
      .createQueryBuilder('lot')
      .leftJoinAndSelect('lot.inspections', 'inspection')
      .where('lot.company_id = :companyId', { companyId })
      .orderBy('lot.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    if (filters.mill_id) {
      qb.andWhere('lot.mill_id = :millId', { millId: filters.mill_id });
    }
    if (filters.status) {
      qb.andWhere('lot.status = :status', { status: filters.status });
    }
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async getFinishedGoodsLot(
    lotId: string,
    companyId: string,
  ): Promise<FinishedGoodsLotEntity> {
    const lot = await this.lotRepo.findOne({
      where: { id: lotId, company_id: companyId },
      relations: [
        'source_production_output',
        'source_production_output.production_batch',
        'source_finished_goods_lot',
        'inspections',
        'stock_movements',
      ],
    });
    if (!lot) {
      throw new NotFoundException('Finished-goods lot not found');
    }
    return lot;
  }

  async listPackagingRuns(
    companyId: string,
    filters: { page?: number; limit?: number; mill_id?: string },
  ) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const qb = this.packagingRunRepo
      .createQueryBuilder('run')
      .leftJoinAndSelect('run.output_lot', 'output_lot')
      .where('run.company_id = :companyId', { companyId })
      .orderBy('run.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    if (filters.mill_id) {
      qb.andWhere('run.mill_id = :millId', { millId: filters.mill_id });
    }
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  private statusForDecision(
    decision: QualityInspectionDecision,
  ): FinishedGoodsStatus {
    switch (decision) {
      case QualityInspectionDecision.RELEASED:
        return FinishedGoodsStatus.RELEASED;
      case QualityInspectionDecision.DOWNGRADED:
        return FinishedGoodsStatus.DOWNGRADED;
      case QualityInspectionDecision.REJECTED:
        return FinishedGoodsStatus.REJECTED;
    }
  }

  private async createMovement(
    manager: EntityManager,
    lot: FinishedGoodsLotEntity,
    movement: {
      movement_type: FinishedGoodsMovementType;
      direction: FinishedGoodsMovementDirection;
      quantity_kg: string;
      balance_after_kg: string;
      from_location: string;
      to_location: string;
      source_transaction: string | null;
      relatedLotId?: string;
      notes: string;
      userId: string;
    },
  ): Promise<FinishedGoodsStockMovementEntity> {
    return manager.save(
      FinishedGoodsStockMovementEntity,
      manager.create(FinishedGoodsStockMovementEntity, {
        finished_goods_lot_id: lot.id,
        company_id: lot.company_id,
        mill_id: lot.mill_id,
        ownership_type: lot.ownership_type,
        owner_reference: lot.owner_reference,
        movement_type: movement.movement_type,
        direction: movement.direction,
        quantity_kg: movement.quantity_kg,
        balance_after_kg: movement.balance_after_kg,
        from_location: movement.from_location,
        to_location: movement.to_location,
        source_transaction: movement.source_transaction,
        related_lot_id: movement.relatedLotId ?? null,
        created_by: movement.userId,
        notes: movement.notes,
      }),
    );
  }
}
