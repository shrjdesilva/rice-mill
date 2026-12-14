import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  PaddyLotEntity,
  StockMovementEntity,
  ProductionBatchEntity,
  ProductionOutputEntity,
  ProductionVarianceEntity,
  OwnershipType,
  PaddyLotStatus,
  MovementType,
  MovementDirection,
  BatchType,
  BatchStatus,
  OutputType,
  VarianceStatus,
} from './entities/inventory-production.entity.js';
import {
  CreatePaddyLotDto,
  UpdatePaddyLotStatusDto,
  CreateStockMovementDto,
  ReverseStockMovementDto,
  CreateProductionBatchDto,
  UpdateBatchStatusDto,
  RecordProductionOutputsDto,
  ReviewVarianceDto,
} from './dto/inventory-production.dto.js';
import { AuditService } from '../audit/audit.service.js';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function toDec(n: number): string {
  return round2(n).toFixed(2);
}

@Injectable()
export class InventoryProductionService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(PaddyLotEntity)
    private readonly paddyLotRepo: Repository<PaddyLotEntity>,
    @InjectRepository(StockMovementEntity)
    private readonly stockMovementRepo: Repository<StockMovementEntity>,
    @InjectRepository(ProductionBatchEntity)
    private readonly batchRepo: Repository<ProductionBatchEntity>,
    @InjectRepository(ProductionOutputEntity)
    private readonly outputRepo: Repository<ProductionOutputEntity>,
    @InjectRepository(ProductionVarianceEntity)
    private readonly varianceRepo: Repository<ProductionVarianceEntity>,
    private readonly auditService: AuditService,
  ) {}

  // ==================== PADDY LOTS ====================

  async createPaddyLot(
    dto: CreatePaddyLotDto,
    companyId: string,
    userId: string,
  ): Promise<PaddyLotEntity> {
    if (
      dto.ownership_type === OwnershipType.CUSTOMER_OWNED_PADDY &&
      !dto.owner_reference
    ) {
      throw new BadRequestException(
        'Customer-owned paddy lots require an owner_reference (customer job or PO reference)',
      );
    }

    const existing = await this.paddyLotRepo.findOne({
      where: { lot_number: dto.lot_number },
    });
    if (existing) {
      throw new BadRequestException(`Lot number ${dto.lot_number} already exists`);
    }

    const savedLot = await this.dataSource.transaction(async (manager) => {
      const lot = manager.create(PaddyLotEntity, {
        lot_number: dto.lot_number,
        company_id: companyId,
        mill_id: dto.mill_id,
        warehouse_name: dto.warehouse_name,
        ownership_type: dto.ownership_type,
        owner_reference: dto.owner_reference ?? null,
        owner_name: dto.owner_name ?? null,
        paddy_variety: dto.paddy_variety,
        grade_code: dto.grade_code || 'GRADE_A',
        quantity_received_kg: toDec(dto.quantity_received_kg),
        current_quantity_kg: toDec(dto.quantity_received_kg),
        moisture_percent: toDec(dto.moisture_percent ?? 14),
        unit_cost_lkr: dto.unit_cost_lkr !== undefined ? toDec(dto.unit_cost_lkr) : null,
        received_date: new Date(),
        status: PaddyLotStatus.ACTIVE,
        notes: dto.notes ?? null,
        created_by: userId,
      });

      const createdLot = await manager.save(PaddyLotEntity, lot);

      const initialMovement = manager.create(StockMovementEntity, {
        paddy_lot_id: createdLot.id,
        company_id: companyId,
        mill_id: dto.mill_id,
        ownership_type: dto.ownership_type,
        owner_reference: dto.owner_reference ?? null,
        movement_type: MovementType.RECEIPT,
        direction: MovementDirection.IN,
        quantity_kg: toDec(dto.quantity_received_kg),
        balance_after_kg: toDec(dto.quantity_received_kg),
        from_location: dto.owner_name || 'SUPPLIER_GATE',
        to_location: dto.warehouse_name,
        source_transaction: dto.lot_number,
        created_by: userId,
        notes: 'Initial paddy lot receipt',
      });

      await manager.save(StockMovementEntity, initialMovement);
      return createdLot;
    });

    await this.auditService.logAction({
      user_id: userId,
      action: 'CREATE_PADDY_LOT',
      entity_type: 'PaddyLot',
      entity_id: savedLot.id,
      new_values: {
        lot_number: savedLot.lot_number,
        ownership_type: savedLot.ownership_type,
        quantity_received_kg: savedLot.quantity_received_kg,
      },
    });

    return savedLot;
  }

  async listPaddyLots(
    companyId: string,
    filters: {
      page?: number;
      limit?: number;
      ownership_type?: OwnershipType;
      mill_id?: string;
      status?: PaddyLotStatus;
    },
  ) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 10));

    const qb = this.paddyLotRepo
      .createQueryBuilder('lot')
      .where('lot.company_id = :companyId', { companyId })
      .orderBy('lot.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.ownership_type) {
      qb.andWhere('lot.ownership_type = :ownershipType', {
        ownershipType: filters.ownership_type,
      });
    }
    if (filters.mill_id) {
      qb.andWhere('lot.mill_id = :millId', { millId: filters.mill_id });
    }
    if (filters.status) {
      qb.andWhere('lot.status = :status', { status: filters.status });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async getPaddyLotById(id: string, companyId: string): Promise<PaddyLotEntity> {
    const lot = await this.paddyLotRepo.findOne({
      where: { id, company_id: companyId },
      relations: ['movements'],
    });
    if (!lot) {
      throw new NotFoundException('Paddy lot not found');
    }
    return lot;
  }

  async updatePaddyLotStatus(
    id: string,
    dto: UpdatePaddyLotStatusDto,
    companyId: string,
    userId: string,
  ): Promise<PaddyLotEntity> {
    const lot = await this.getPaddyLotById(id, companyId);
    const oldStatus = lot.status;
    lot.status = dto.status;
    if (dto.notes !== undefined) {
      lot.notes = dto.notes;
    }
    const updated = await this.paddyLotRepo.save(lot);

    await this.auditService.logAction({
      user_id: userId,
      action: 'UPDATE_PADDY_LOT_STATUS',
      entity_type: 'PaddyLot',
      entity_id: lot.id,
      old_values: { status: oldStatus },
      new_values: { status: dto.status },
      reason: dto.notes,
    });

    return updated;
  }

  // ==================== IMMUTABLE STOCK LEDGER ====================

  async recordStockMovement(
    dto: CreateStockMovementDto,
    companyId: string,
    userId: string,
  ): Promise<StockMovementEntity> {
    if (dto.movement_type === MovementType.REVERSAL) {
      throw new BadRequestException('Use the reversal endpoint to reverse a movement');
    }

    const isOut = [
      MovementType.ISSUE,
      MovementType.TRANSFER,
      MovementType.PRODUCTION_INPUT,
      MovementType.PROCESS_LOSS,
    ].includes(dto.movement_type);
    const direction = isOut ? MovementDirection.OUT : MovementDirection.IN;

    const movement = await this.dataSource.transaction(async (manager) => {
      const lot = await manager.findOne(PaddyLotEntity, {
        where: { id: dto.paddy_lot_id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lot) {
        throw new NotFoundException('Paddy lot not found');
      }

      if (lot.status === PaddyLotStatus.REJECTED || lot.status === PaddyLotStatus.QUARANTINE) {
        throw new BadRequestException(
          `Cannot move stock for lot in ${lot.status} status`,
        );
      }

      const currentQty = round2(parseFloat(lot.current_quantity_kg));
      const moveQty = round2(dto.quantity_kg);

      let newBalance: number;
      if (direction === MovementDirection.OUT) {
        if (currentQty < moveQty) {
          throw new BadRequestException(
            `Insufficient stock in lot ${lot.lot_number}: available ${currentQty} kg, requested ${moveQty} kg`,
          );
        }
        newBalance = round2(currentQty - moveQty);
      } else {
        newBalance = round2(currentQty + moveQty);
      }

      lot.current_quantity_kg = toDec(newBalance);
      if (newBalance === 0) {
        lot.status = PaddyLotStatus.DEPLETED;
      } else if (lot.status === PaddyLotStatus.DEPLETED && newBalance > 0) {
        lot.status = PaddyLotStatus.ACTIVE;
      }
      await manager.save(PaddyLotEntity, lot);

      const entry = manager.create(StockMovementEntity, {
        paddy_lot_id: lot.id,
        company_id: companyId,
        mill_id: lot.mill_id,
        ownership_type: lot.ownership_type,
        owner_reference: lot.owner_reference,
        movement_type: dto.movement_type,
        direction,
        quantity_kg: toDec(moveQty),
        balance_after_kg: toDec(newBalance),
        from_location: dto.from_location,
        to_location: dto.to_location,
        source_transaction: dto.source_transaction ?? null,
        created_by: userId,
        notes: dto.notes ?? null,
      });

      return manager.save(StockMovementEntity, entry);
    });

    await this.auditService.logAction({
      user_id: userId,
      action: 'RECORD_STOCK_MOVEMENT',
      entity_type: 'StockMovement',
      entity_id: movement.id,
      new_values: {
        paddy_lot_id: movement.paddy_lot_id,
        movement_type: movement.movement_type,
        direction: movement.direction,
        quantity_kg: movement.quantity_kg,
        balance_after_kg: movement.balance_after_kg,
      },
    });

    return movement;
  }

  async reverseStockMovement(
    movementId: string,
    dto: ReverseStockMovementDto,
    companyId: string,
    userId: string,
  ): Promise<StockMovementEntity> {
    const reversal = await this.dataSource.transaction(async (manager) => {
      const original = await manager.findOne(StockMovementEntity, {
        where: { id: movementId, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!original) {
        throw new NotFoundException('Stock movement not found');
      }
      if (original.is_reversed) {
        throw new BadRequestException('Stock movement has already been reversed');
      }
      if (original.movement_type === MovementType.REVERSAL) {
        throw new BadRequestException('Cannot reverse a reversal entry');
      }

      const lot = await manager.findOne(PaddyLotEntity, {
        where: { id: original.paddy_lot_id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lot) {
        throw new NotFoundException('Associated paddy lot not found');
      }

      const currentQty = round2(parseFloat(lot.current_quantity_kg));
      const origQty = round2(parseFloat(original.quantity_kg));

      const reverseDirection =
        original.direction === MovementDirection.IN
          ? MovementDirection.OUT
          : MovementDirection.IN;

      let newBalance: number;
      if (reverseDirection === MovementDirection.OUT) {
        if (currentQty < origQty) {
          throw new BadRequestException(
            `Cannot reverse receipt: current stock (${currentQty} kg) is less than receipt quantity (${origQty} kg)`,
          );
        }
        newBalance = round2(currentQty - origQty);
      } else {
        newBalance = round2(currentQty + origQty);
      }

      lot.current_quantity_kg = toDec(newBalance);
      if (newBalance === 0) {
        lot.status = PaddyLotStatus.DEPLETED;
      } else if (lot.status === PaddyLotStatus.DEPLETED && newBalance > 0) {
        lot.status = PaddyLotStatus.ACTIVE;
      }
      await manager.save(PaddyLotEntity, lot);

      original.is_reversed = true;
      await manager.save(StockMovementEntity, original);

      const reversalEntry = manager.create(StockMovementEntity, {
        paddy_lot_id: lot.id,
        company_id: companyId,
        mill_id: lot.mill_id,
        ownership_type: lot.ownership_type,
        owner_reference: lot.owner_reference,
        movement_type: MovementType.REVERSAL,
        direction: reverseDirection,
        quantity_kg: toDec(origQty),
        balance_after_kg: toDec(newBalance),
        from_location: original.to_location,
        to_location: original.from_location,
        source_transaction: `REV:${original.source_transaction || original.id}`,
        reversal_of_id: original.id,
        created_by: userId,
        notes: `Reversal reason: ${dto.reason}`,
      });

      return manager.save(StockMovementEntity, reversalEntry);
    });

    await this.auditService.logAction({
      user_id: userId,
      action: 'REVERSE_STOCK_MOVEMENT',
      entity_type: 'StockMovement',
      entity_id: reversal.id,
      reason: dto.reason,
      new_values: {
        reversal_of_id: reversal.reversal_of_id,
        quantity_kg: reversal.quantity_kg,
        balance_after_kg: reversal.balance_after_kg,
      },
    });

    return reversal;
  }

  async getStockLedger(
    companyId: string,
    filters: { paddy_lot_id?: string; mill_id?: string; page?: number; limit?: number },
  ) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));

    const qb = this.stockMovementRepo
      .createQueryBuilder('mv')
      .leftJoinAndSelect('mv.paddy_lot', 'lot')
      .where('mv.company_id = :companyId', { companyId })
      .orderBy('mv.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.paddy_lot_id) {
      qb.andWhere('mv.paddy_lot_id = :lotId', { lotId: filters.paddy_lot_id });
    }
    if (filters.mill_id) {
      qb.andWhere('mv.mill_id = :millId', { millId: filters.mill_id });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  // ==================== PRODUCTION BATCHES & RECONCILIATION ====================

  async createProductionBatch(
    dto: CreateProductionBatchDto,
    companyId: string,
    userId: string,
  ): Promise<ProductionBatchEntity> {
    const existing = await this.batchRepo.findOne({
      where: { batch_number: dto.batch_number },
    });
    if (existing) {
      throw new BadRequestException(`Batch number ${dto.batch_number} already exists`);
    }

    const savedBatch = await this.dataSource.transaction(async (manager) => {
      const lot = await manager.findOne(PaddyLotEntity, {
        where: { id: dto.paddy_lot_id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lot) {
        throw new NotFoundException('Source paddy lot not found');
      }

      // Enforce strict ownership separation
      if (
        dto.batch_type === BatchType.COMPANY_PRODUCTION &&
        lot.ownership_type !== OwnershipType.COMPANY_OWNED_PADDY
      ) {
        throw new BadRequestException(
          `Ownership mismatch: Company production batch cannot consume ${lot.ownership_type} lot`,
        );
      }

      if (dto.batch_type === BatchType.CUSTOMER_MILLING) {
        if (lot.ownership_type !== OwnershipType.CUSTOMER_OWNED_PADDY) {
          throw new BadRequestException(
            `Ownership mismatch: Customer milling job cannot consume ${lot.ownership_type} lot`,
          );
        }
        if (!dto.customer_job_ref && !lot.owner_reference) {
          throw new BadRequestException(
            'Customer milling job requires a customer_job_ref',
          );
        }
      }

      if (
        lot.status === PaddyLotStatus.QUARANTINE ||
        lot.status === PaddyLotStatus.REJECTED
      ) {
        throw new BadRequestException(
          `Cannot mill paddy lot in ${lot.status} status`,
        );
      }

      const availableQty = round2(parseFloat(lot.current_quantity_kg));
      const inputQty = round2(dto.input_quantity_kg);

      if (availableQty < inputQty) {
        throw new BadRequestException(
          `Insufficient paddy stock in lot ${lot.lot_number}: available ${availableQty} kg, requested ${inputQty} kg`,
        );
      }

      const newBalance = round2(availableQty - inputQty);
      lot.current_quantity_kg = toDec(newBalance);
      lot.status = newBalance === 0 ? PaddyLotStatus.DEPLETED : PaddyLotStatus.PROCESSING;
      await manager.save(PaddyLotEntity, lot);

      const batch = manager.create(ProductionBatchEntity, {
        batch_number: dto.batch_number,
        company_id: companyId,
        mill_id: dto.mill_id,
        warehouse_name: dto.warehouse_name,
        batch_type: dto.batch_type,
        ownership_type: lot.ownership_type,
        customer_job_ref: dto.customer_job_ref || lot.owner_reference,
        customer_name: dto.customer_name || lot.owner_name,
        paddy_lot_id: lot.id,
        paddy_variety: lot.paddy_variety,
        grade_code: lot.grade_code,
        input_quantity_kg: toDec(inputQty),
        moisture_input_percent: lot.moisture_percent,
        recovery_benchmark_percent: toDec(dto.recovery_benchmark_percent ?? 60),
        machine_name: dto.machine_name ?? null,
        operator_name: dto.operator_name ?? null,
        status: BatchStatus.IN_PROGRESS,
        process_start_date: new Date(),
        milling_fee_lkr:
          dto.milling_fee_lkr !== undefined ? toDec(dto.milling_fee_lkr) : null,
        created_by: userId,
        notes: dto.notes ?? null,
      });

      const createdBatch = await manager.save(ProductionBatchEntity, batch);

      const consumptionMovement = manager.create(StockMovementEntity, {
        paddy_lot_id: lot.id,
        company_id: companyId,
        mill_id: dto.mill_id,
        ownership_type: lot.ownership_type,
        owner_reference: lot.owner_reference,
        movement_type: MovementType.PRODUCTION_INPUT,
        direction: MovementDirection.OUT,
        quantity_kg: toDec(inputQty),
        balance_after_kg: toDec(newBalance),
        from_location: lot.warehouse_name,
        to_location: `MILL_FLOOR:${dto.machine_name || 'DEFAULT'}`,
        source_transaction: dto.batch_number,
        created_by: userId,
        notes: `Consumed in ${dto.batch_type} batch ${dto.batch_number}`,
      });

      await manager.save(StockMovementEntity, consumptionMovement);

      return createdBatch;
    });

    await this.auditService.logAction({
      user_id: userId,
      action: 'CREATE_PRODUCTION_BATCH',
      entity_type: 'ProductionBatch',
      entity_id: savedBatch.id,
      new_values: {
        batch_number: savedBatch.batch_number,
        batch_type: savedBatch.batch_type,
        ownership_type: savedBatch.ownership_type,
        input_quantity_kg: savedBatch.input_quantity_kg,
      },
    });

    return savedBatch;
  }

  async listProductionBatches(
    companyId: string,
    filters: {
      page?: number;
      limit?: number;
      batch_type?: BatchType;
      status?: BatchStatus;
      mill_id?: string;
    },
  ) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 10));

    const qb = this.batchRepo
      .createQueryBuilder('batch')
      .leftJoinAndSelect('batch.paddy_lot', 'lot')
      .leftJoinAndSelect('batch.outputs', 'outputs')
      .leftJoinAndSelect('batch.variance', 'variance')
      .where('batch.company_id = :companyId', { companyId })
      .orderBy('batch.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.batch_type) {
      qb.andWhere('batch.batch_type = :batchType', {
        batchType: filters.batch_type,
      });
    }
    if (filters.status) {
      qb.andWhere('batch.status = :status', { status: filters.status });
    }
    if (filters.mill_id) {
      qb.andWhere('batch.mill_id = :millId', { millId: filters.mill_id });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async getProductionBatchById(
    id: string,
    companyId: string,
  ): Promise<ProductionBatchEntity> {
    const batch = await this.batchRepo.findOne({
      where: { id, company_id: companyId },
      relations: ['paddy_lot', 'outputs', 'variance'],
    });
    if (!batch) {
      throw new NotFoundException('Production batch not found');
    }
    return batch;
  }

  async updateBatchStatus(
    id: string,
    dto: UpdateBatchStatusDto,
    companyId: string,
    userId: string,
  ): Promise<ProductionBatchEntity> {
    const batch = await this.getProductionBatchById(id, companyId);
    const oldStatus = batch.status;
    batch.status = dto.status;
    if (dto.moisture_output_percent !== undefined) {
      batch.moisture_output_percent = toDec(dto.moisture_output_percent);
    }
    if (dto.status === BatchStatus.COMPLETED && !batch.process_end_date) {
      batch.process_end_date = new Date();
    }
    if (dto.notes !== undefined) {
      batch.notes = dto.notes;
    }

    const updated = await this.batchRepo.save(batch);

    await this.auditService.logAction({
      user_id: userId,
      action: 'UPDATE_BATCH_STATUS',
      entity_type: 'ProductionBatch',
      entity_id: batch.id,
      old_values: { status: oldStatus },
      new_values: { status: dto.status },
    });

    return updated;
  }

  async recordProductionOutputs(
    batchId: string,
    dto: RecordProductionOutputsDto,
    companyId: string,
    userId: string,
  ): Promise<{ batch: ProductionBatchEntity; variance: ProductionVarianceEntity }> {
    const result = await this.dataSource.transaction(async (manager) => {
      const batch = await manager.findOne(ProductionBatchEntity, {
        where: { id: batchId, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!batch) {
        throw new NotFoundException('Production batch not found');
      }
      if (batch.status === BatchStatus.CANCELLED) {
        throw new BadRequestException('Cannot record outputs for a cancelled batch');
      }

      const isCustomerOwned = batch.ownership_type === OwnershipType.CUSTOMER_OWNED_PADDY;

      for (const item of dto.outputs) {
        const isRice =
          item.output_type === OutputType.WHOLE_RICE ||
          item.output_type === OutputType.BROKEN_RICE;

        const outputOwnership = isRice
          ? isCustomerOwned
            ? OwnershipType.CUSTOMER_OWNED_RICE
            : OwnershipType.COMPANY_OWNED_RICE
          : isCustomerOwned
            ? OwnershipType.CUSTOMER_OWNED_BYPRODUCT
            : OwnershipType.COMPANY_OWNED_BYPRODUCT;

        const outputEntity = manager.create(ProductionOutputEntity, {
          production_batch_id: batch.id,
          output_type: item.output_type,
          ownership_type: outputOwnership,
          quantity_kg: toDec(item.quantity_kg),
          quality_grade: item.quality_grade || 'GRADE_A',
          moisture_percent:
            item.moisture_percent !== undefined ? toDec(item.moisture_percent) : null,
          target_warehouse: item.target_warehouse,
          recorded_by: userId,
          recorded_at: new Date(),
          notes: item.notes ?? null,
        });

        await manager.save(ProductionOutputEntity, outputEntity);
      }

      // Recalculate totals across all outputs for this batch
      const allOutputs = await manager.find(ProductionOutputEntity, {
        where: { production_batch_id: batch.id },
      });

      let wholeRice = 0;
      let brokenRice = 0;
      let bran = 0;
      let husk = 0;
      let otherByproduct = 0;

      for (const out of allOutputs) {
        const qty = parseFloat(out.quantity_kg);
        switch (out.output_type) {
          case OutputType.WHOLE_RICE:
            wholeRice = round2(wholeRice + qty);
            break;
          case OutputType.BROKEN_RICE:
            brokenRice = round2(brokenRice + qty);
            break;
          case OutputType.BRAN:
            bran = round2(bran + qty);
            break;
          case OutputType.HUSK:
            husk = round2(husk + qty);
            break;
          default:
            otherByproduct = round2(otherByproduct + qty);
        }
      }

      const totalActualOutput = round2(
        wholeRice + brokenRice + bran + husk + otherByproduct,
      );
      const inputQty = round2(parseFloat(batch.input_quantity_kg));
      const benchmarkPct = round2(parseFloat(batch.recovery_benchmark_percent));
      const expectedOutput = round2((inputQty * benchmarkPct) / 100);

      let variance = await manager.findOne(ProductionVarianceEntity, {
        where: { production_batch_id: batch.id },
      });

      const explainedLoss = round2(
        dto.explained_loss_kg !== undefined
          ? dto.explained_loss_kg
          : variance
            ? parseFloat(variance.explained_loss_kg)
            : 0,
      );

      // Input quantity = total recorded outputs + recorded process losses + unexplained variance
      const unexplainedVariance = round2(
        inputQty - totalActualOutput - explainedLoss,
      );
      const variancePercent =
        inputQty > 0 ? round2((unexplainedVariance / inputQty) * 100) : 0;

      const status =
        unexplainedVariance === 0
          ? VarianceStatus.RECONCILED
          : VarianceStatus.PENDING_REVIEW;

      if (!variance) {
        variance = manager.create(ProductionVarianceEntity, {
          production_batch_id: batch.id,
          input_quantity_kg: toDec(inputQty),
          expected_output_kg: toDec(expectedOutput),
          total_actual_output_kg: toDec(totalActualOutput),
          whole_rice_kg: toDec(wholeRice),
          broken_rice_kg: toDec(brokenRice),
          bran_kg: toDec(bran),
          husk_kg: toDec(husk),
          other_byproduct_kg: toDec(otherByproduct),
          explained_loss_kg: toDec(explainedLoss),
          unexplained_variance_kg: toDec(unexplainedVariance),
          variance_percent: toDec(variancePercent),
          status,
          investigation_notes: dto.investigation_notes ?? null,
          submitted_by: userId,
        });
      } else {
        variance.total_actual_output_kg = toDec(totalActualOutput);
        variance.whole_rice_kg = toDec(wholeRice);
        variance.broken_rice_kg = toDec(brokenRice);
        variance.bran_kg = toDec(bran);
        variance.husk_kg = toDec(husk);
        variance.other_byproduct_kg = toDec(otherByproduct);
        variance.explained_loss_kg = toDec(explainedLoss);
        variance.unexplained_variance_kg = toDec(unexplainedVariance);
        variance.variance_percent = toDec(variancePercent);
        variance.status = status;
        variance.submitted_by = userId;
        if (dto.investigation_notes !== undefined) {
          variance.investigation_notes = dto.investigation_notes;
        }
      }

      const savedVariance = await manager.save(ProductionVarianceEntity, variance);

      if (dto.moisture_output_percent !== undefined) {
        batch.moisture_output_percent = toDec(dto.moisture_output_percent);
      }
      batch.status = BatchStatus.COMPLETED;
      batch.process_end_date = new Date();
      const savedBatch = await manager.save(ProductionBatchEntity, batch);

      return { batch: savedBatch, variance: savedVariance };
    });

    await this.auditService.logAction({
      user_id: userId,
      action: 'RECORD_PRODUCTION_OUTPUTS',
      entity_type: 'ProductionBatch',
      entity_id: batchId,
      new_values: {
        total_actual_output_kg: result.variance.total_actual_output_kg,
        explained_loss_kg: result.variance.explained_loss_kg,
        unexplained_variance_kg: result.variance.unexplained_variance_kg,
        variance_status: result.variance.status,
      },
    });

    return result;
  }

  async reviewVariance(
    batchId: string,
    dto: ReviewVarianceDto,
    companyId: string,
    userId: string,
  ): Promise<ProductionVarianceEntity> {
    const batch = await this.getProductionBatchById(batchId, companyId);
    if (!batch.variance) {
      throw new NotFoundException('No variance record found for this batch');
    }

    // Segregation of duties: user cannot approve/reject their own submitted variance
    if (batch.variance.submitted_by && batch.variance.submitted_by === userId) {
      throw new ForbiddenException(
        'Segregation of duties violation: you cannot approve or reject a variance you submitted',
      );
    }

    batch.variance.status =
      dto.decision === 'APPROVED' ? VarianceStatus.APPROVED : VarianceStatus.REJECTED;
    batch.variance.investigation_notes = dto.investigation_notes;
    batch.variance.approved_by = userId;
    batch.variance.approved_at = new Date();

    const saved = await this.varianceRepo.save(batch.variance);

    await this.auditService.logAction({
      user_id: userId,
      action: `VARIANCE_${dto.decision}`,
      entity_type: 'ProductionVariance',
      entity_id: saved.id,
      reason: dto.investigation_notes,
      new_values: {
        status: saved.status,
        unexplained_variance_kg: saved.unexplained_variance_kg,
      },
    });

    return saved;
  }

  async getInventorySummary(companyId: string, millId: string) {
    const lots = await this.paddyLotRepo.find({
      where: { company_id: companyId, mill_id: millId },
    });

    let companyOwnedKg = 0;
    let customerOwnedKg = 0;
    let quarantineOrRejectedKg = 0;

    for (const lot of lots) {
      const qty = parseFloat(lot.current_quantity_kg);
      if (lot.ownership_type === OwnershipType.COMPANY_OWNED_PADDY) {
        companyOwnedKg = round2(companyOwnedKg + qty);
      } else if (lot.ownership_type === OwnershipType.CUSTOMER_OWNED_PADDY) {
        customerOwnedKg = round2(customerOwnedKg + qty);
      } else {
        quarantineOrRejectedKg = round2(quarantineOrRejectedKg + qty);
      }
    }

    const activeBatches = await this.batchRepo.count({
      where: { company_id: companyId, mill_id: millId, status: BatchStatus.IN_PROGRESS },
    });
    const pendingVariances = await this.varianceRepo
      .createQueryBuilder('v')
      .innerJoin('v.production_batch', 'b')
      .where('b.company_id = :companyId', { companyId })
      .andWhere('b.mill_id = :millId', { millId })
      .andWhere('v.status = :status', { status: VarianceStatus.PENDING_REVIEW })
      .getCount();

    return {
      company_owned_paddy_kg: companyOwnedKg,
      customer_owned_paddy_kg: customerOwnedKg,
      quarantine_or_rejected_kg: quarantineOrRejectedKg,
      total_lots: lots.length,
      active_batches: activeBatches,
      pending_variance_reviews: pendingVariances,
    };
  }
}
