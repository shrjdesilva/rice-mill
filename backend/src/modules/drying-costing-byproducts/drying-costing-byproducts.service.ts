import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  ByProductLotEntity,
  DryingBatchEntity,
  ProductionBatchCostEntity,
} from './entities/drying-costing-byproducts.entity.js';
import {
  CompleteDryingBatchDto,
  CreateByProductLotDto,
  CreateDryingBatchDto,
  DispatchByProductDto,
  UpsertProductionBatchCostDto,
} from './dto/drying-costing-byproducts.dto.js';
import {
  BatchType,
  MovementDirection,
  MovementType,
  OutputType,
  PaddyLotEntity,
  ProductionBatchEntity,
  ProductionOutputEntity,
  StockMovementEntity,
} from '../inventory-production/entities/inventory-production.entity.js';
import { AuditService } from '../audit/audit.service.js';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

@Injectable()
export class DryingCostingByProductsService {
  constructor(
    @InjectRepository(DryingBatchEntity)
    private readonly dryingRepository: Repository<DryingBatchEntity>,
    @InjectRepository(ProductionBatchCostEntity)
    private readonly costRepository: Repository<ProductionBatchCostEntity>,
    @InjectRepository(ByProductLotEntity)
    private readonly byProductRepository: Repository<ByProductLotEntity>,
    @InjectRepository(PaddyLotEntity)
    private readonly paddyLotRepository: Repository<PaddyLotEntity>,
    @InjectRepository(ProductionBatchEntity)
    private readonly batchRepository: Repository<ProductionBatchEntity>,
    @InjectRepository(ProductionOutputEntity)
    private readonly outputRepository: Repository<ProductionOutputEntity>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // ==================== M19: DRYING & PADDY PREPARATION ====================

  async listDryingBatches(companyId: string, millId?: string): Promise<DryingBatchEntity[]> {
    return this.dryingRepository.find({
      where: millId ? { company_id: companyId, mill_id: millId } : { company_id: companyId },
      order: { created_at: 'DESC' },
      take: 100,
    });
  }

  async createDryingBatch(
    companyId: string,
    actorUserId: string,
    dto: CreateDryingBatchDto,
  ): Promise<DryingBatchEntity> {
    const lot = await this.paddyLotRepository.findOne({
      where: { id: dto.paddy_lot_id, company_id: companyId, mill_id: dto.mill_id },
    });
    if (!lot) throw new NotFoundException('Paddy lot not found in this mill');

    if (dto.input_quantity_kg > Number(lot.current_quantity_kg)) {
      throw new BadRequestException(
        `Drying input (${dto.input_quantity_kg} kg) exceeds available lot stock (${lot.current_quantity_kg} kg)`,
      );
    }

    const count = await this.dryingRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const dryingNumber = `DRY-${String(count + 1).padStart(5, '0')}`;

    const fuel = dto.fuel_cost_lkr ?? 0;
    const elec = dto.electricity_cost_lkr ?? 0;
    const labour = dto.labour_cost_lkr ?? 0;
    const totalCost = round2(fuel + elec + labour);

    const saved = await this.dryingRepository.save(
      this.dryingRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        drying_number: dryingNumber,
        paddy_lot_id: lot.id,
        ownership_type: lot.ownership_type,
        dryer_name: dto.dryer_name.trim(),
        input_quantity_kg: round2(dto.input_quantity_kg).toFixed(2),
        initial_moisture_percent: round2(dto.initial_moisture_percent).toFixed(2),
        target_moisture_percent: round2(dto.target_moisture_percent ?? 14).toFixed(2),
        temperature_celsius:
          dto.temperature_celsius != null ? round2(dto.temperature_celsius).toFixed(2) : null,
        fuel_cost_lkr: round2(fuel).toFixed(2),
        electricity_cost_lkr: round2(elec).toFixed(2),
        labour_cost_lkr: round2(labour).toFixed(2),
        total_drying_cost_lkr: totalCost.toFixed(2),
        status: 'IN_PROGRESS',
        started_at: new Date(),
        created_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'DRYING_BATCH_STARTED',
      entity_type: 'drying_batch',
      entity_id: saved.id,
      new_values: {
        drying_number: saved.drying_number,
        paddy_lot_id: saved.paddy_lot_id,
        input_quantity_kg: saved.input_quantity_kg,
        initial_moisture_percent: saved.initial_moisture_percent,
      },
    });
    return saved;
  }

  async completeDryingBatch(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: CompleteDryingBatchDto,
  ): Promise<DryingBatchEntity> {
    return this.dataSource.transaction(async (manager) => {
      const dryingRepo = manager.getRepository(DryingBatchEntity);
      const lotRepo = manager.getRepository(PaddyLotEntity);
      const movementRepo = manager.getRepository(StockMovementEntity);

      const batch = await dryingRepo.findOne({
        where: { id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!batch) throw new NotFoundException('Drying batch not found');
      if (batch.status !== 'IN_PROGRESS') {
        throw new BadRequestException('Only IN_PROGRESS drying batches can be completed');
      }

      const inputKg = Number(batch.input_quantity_kg);
      if (dto.output_quantity_kg > inputKg) {
        throw new BadRequestException(
          `Drying output (${dto.output_quantity_kg} kg) cannot exceed input (${inputKg} kg)`,
        );
      }

      const lossKg = round2(inputKg - dto.output_quantity_kg);
      const fuel = dto.fuel_cost_lkr ?? Number(batch.fuel_cost_lkr);
      const elec = dto.electricity_cost_lkr ?? Number(batch.electricity_cost_lkr);
      const labour = dto.labour_cost_lkr ?? Number(batch.labour_cost_lkr);
      const totalCost = round2(fuel + elec + labour);

      batch.output_quantity_kg = round2(dto.output_quantity_kg).toFixed(2);
      batch.moisture_loss_kg = lossKg.toFixed(2);
      batch.final_moisture_percent = round2(dto.final_moisture_percent).toFixed(2);
      batch.fuel_cost_lkr = round2(fuel).toFixed(2);
      batch.electricity_cost_lkr = round2(elec).toFixed(2);
      batch.labour_cost_lkr = round2(labour).toFixed(2);
      batch.total_drying_cost_lkr = totalCost.toFixed(2);
      batch.status = 'COMPLETED';
      batch.completed_at = new Date();
      if (dto.notes) batch.notes = dto.notes.trim();

      const saved = await dryingRepo.save(batch);

      // Update lot moisture & deduct moisture evaporation loss cleanly in stock ledger
      const lot = await lotRepo.findOne({
        where: { id: batch.paddy_lot_id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (lot) {
        lot.moisture_percent = saved.final_moisture_percent!;
        if (lossKg > 0) {
          const nextQty = Math.max(0, round2(Number(lot.current_quantity_kg) - lossKg));
          lot.current_quantity_kg = nextQty.toFixed(2);
          await movementRepo.save(
            movementRepo.create({
              paddy_lot_id: lot.id,
              company_id: companyId,
              mill_id: lot.mill_id,
              ownership_type: lot.ownership_type,
              owner_reference: lot.owner_reference,
              movement_type: MovementType.PROCESS_LOSS,
              direction: MovementDirection.OUT,
              quantity_kg: lossKg.toFixed(2),
              balance_after_kg: nextQty.toFixed(2),
              from_location: batch.dryer_name,
              to_location: 'MOISTURE_EVAPORATION',
              source_transaction: batch.drying_number,
              notes: `Drying moisture loss (${batch.initial_moisture_percent}% -> ${saved.final_moisture_percent}%)`,
              created_by: actorUserId,
            }),
          );
        }
        await lotRepo.save(lot);
      }

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'DRYING_BATCH_COMPLETED',
        entity_type: 'drying_batch',
        entity_id: saved.id,
        new_values: {
          output_quantity_kg: saved.output_quantity_kg,
          moisture_loss_kg: saved.moisture_loss_kg,
          final_moisture_percent: saved.final_moisture_percent,
          total_drying_cost_lkr: saved.total_drying_cost_lkr,
        },
      });

      return saved;
    });
  }

  // ==================== M20: PRODUCTION COSTING ====================

  async listBatchCosts(companyId: string, millId?: string): Promise<ProductionBatchCostEntity[]> {
    return this.costRepository.find({
      where: millId ? { company_id: companyId, mill_id: millId } : { company_id: companyId },
      order: { updated_at: 'DESC' },
      take: 100,
    });
  }

  async upsertBatchCost(
    companyId: string,
    actorUserId: string,
    dto: UpsertProductionBatchCostDto,
  ): Promise<ProductionBatchCostEntity> {
    const batch = await this.batchRepository.findOne({
      where: { id: dto.production_batch_id, company_id: companyId },
    });
    if (!batch) throw new NotFoundException('Production batch not found in this company');

    let outputRiceKg = dto.output_rice_kg ?? 0;
    if (!outputRiceKg) {
      const outputs = await this.outputRepository.find({
        where: { production_batch_id: batch.id },
      });
      outputRiceKg = round2(
        outputs
          .filter(
            (o) => o.output_type === OutputType.WHOLE_RICE || o.output_type === OutputType.BROKEN_RICE,
          )
          .reduce((sum, o) => sum + Number(o.quantity_kg), 0),
      );
    }

    if (outputRiceKg <= 0) {
      throw new BadRequestException(
        'Output rice quantity (kg) must be greater than 0 to compute production cost per kg',
      );
    }

    const paddyCost = dto.paddy_cost_lkr;
    const transportCost = dto.transport_cost_lkr ?? 0;
    const dryingCost = dto.drying_cost_lkr ?? 0;
    const labourCost = dto.labour_cost_lkr ?? 0;
    const energyCost = dto.electricity_fuel_cost_lkr ?? 0;
    const overheadCost = dto.machine_overhead_lkr ?? 0;
    const packagingCost = dto.packaging_cost_lkr ?? 0;
    const byproductCredit = dto.byproduct_credit_lkr ?? 0;

    const totalCost = round2(
      paddyCost + transportCost + dryingCost + labourCost + energyCost + overheadCost + packagingCost,
    );
    const netRiceCost = Math.max(0, round2(totalCost - byproductCredit));
    const costPerKg = round4(netRiceCost / outputRiceKg);

    const existing = await this.costRepository.findOne({
      where: { production_batch_id: batch.id, company_id: companyId },
    });

    const entity = existing
      ? Object.assign(existing, {
          paddy_cost_lkr: round2(paddyCost).toFixed(2),
          transport_cost_lkr: round2(transportCost).toFixed(2),
          drying_cost_lkr: round2(dryingCost).toFixed(2),
          labour_cost_lkr: round2(labourCost).toFixed(2),
          electricity_fuel_cost_lkr: round2(energyCost).toFixed(2),
          machine_overhead_lkr: round2(overheadCost).toFixed(2),
          packaging_cost_lkr: round2(packagingCost).toFixed(2),
          byproduct_credit_lkr: round2(byproductCredit).toFixed(2),
          total_production_cost_lkr: totalCost.toFixed(2),
          net_rice_cost_lkr: netRiceCost.toFixed(2),
          output_rice_kg: round2(outputRiceKg).toFixed(2),
          cost_per_kg_lkr: costPerKg.toFixed(4),
          calculated_by: actorUserId,
          notes: dto.notes?.trim() || existing.notes,
        })
      : this.costRepository.create({
          company_id: companyId,
          mill_id: batch.mill_id,
          production_batch_id: batch.id,
          paddy_cost_lkr: round2(paddyCost).toFixed(2),
          transport_cost_lkr: round2(transportCost).toFixed(2),
          drying_cost_lkr: round2(dryingCost).toFixed(2),
          labour_cost_lkr: round2(labourCost).toFixed(2),
          electricity_fuel_cost_lkr: round2(energyCost).toFixed(2),
          machine_overhead_lkr: round2(overheadCost).toFixed(2),
          packaging_cost_lkr: round2(packagingCost).toFixed(2),
          byproduct_credit_lkr: round2(byproductCredit).toFixed(2),
          total_production_cost_lkr: totalCost.toFixed(2),
          net_rice_cost_lkr: netRiceCost.toFixed(2),
          output_rice_kg: round2(outputRiceKg).toFixed(2),
          cost_per_kg_lkr: costPerKg.toFixed(4),
          calculated_by: actorUserId,
          notes: dto.notes?.trim() || null,
        });

    const saved = await this.costRepository.save(entity);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'PRODUCTION_BATCH_COST_CALCULATED',
      entity_type: 'production_batch_cost',
      entity_id: saved.id,
      new_values: {
        production_batch_id: batch.id,
        total_production_cost_lkr: saved.total_production_cost_lkr,
        net_rice_cost_lkr: saved.net_rice_cost_lkr,
        cost_per_kg_lkr: saved.cost_per_kg_lkr,
      },
    });
    return saved;
  }

  // ==================== M23: BY-PRODUCT MANAGEMENT ====================

  async listByProductLots(
    companyId: string,
    millId?: string,
    ownershipType?: string,
  ): Promise<ByProductLotEntity[]> {
    const where: Record<string, unknown> = { company_id: companyId };
    if (millId) where.mill_id = millId;
    if (ownershipType) where.ownership_type = ownershipType;

    return this.byProductRepository.find({
      where,
      order: { created_at: 'DESC' },
      take: 100,
    });
  }

  async createByProductLot(
    companyId: string,
    actorUserId: string,
    dto: CreateByProductLotDto,
  ): Promise<ByProductLotEntity> {
    // Enforce ownership segregation when linked to a production batch
    if (dto.production_batch_id) {
      const batch = await this.batchRepository.findOne({
        where: { id: dto.production_batch_id, company_id: companyId },
      });
      if (!batch) throw new NotFoundException('Production batch not found');

      if (
        batch.batch_type === BatchType.CUSTOMER_MILLING &&
        dto.ownership_type === 'COMPANY_OWNED_BYPRODUCT' &&
        dto.settlement_policy !== 'OFFSET_MILLING_FEE'
      ) {
        throw new BadRequestException(
          'Customer-milling by-products cannot be recorded as company-owned unless settlement_policy is OFFSET_MILLING_FEE',
        );
      }
      if (
        batch.batch_type === BatchType.COMPANY_PRODUCTION &&
        dto.ownership_type === 'CUSTOMER_OWNED_BYPRODUCT'
      ) {
        throw new BadRequestException(
          'Company production batches cannot produce customer-owned by-products',
        );
      }
    }

    const count = await this.byProductRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const code = `BYP-${String(count + 1).padStart(5, '0')}`;
    const qty = round2(dto.quantity_kg).toFixed(2);

    const saved = await this.byProductRepository.save(
      this.byProductRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        byproduct_code: code,
        source_production_output_id: dto.source_production_output_id || null,
        production_batch_id: dto.production_batch_id || null,
        byproduct_type: dto.byproduct_type,
        ownership_type: dto.ownership_type,
        owner_reference: dto.owner_reference?.trim() || null,
        owner_name: dto.owner_name?.trim() || null,
        settlement_policy:
          dto.settlement_policy ||
          (dto.ownership_type === 'CUSTOMER_OWNED_BYPRODUCT'
            ? 'RETURNED_TO_CUSTOMER'
            : 'COMPANY_RETAINED'),
        original_quantity_kg: qty,
        current_quantity_kg: qty,
        unit_valuation_lkr:
          dto.unit_valuation_lkr != null ? round2(dto.unit_valuation_lkr).toFixed(2) : null,
        warehouse_name: dto.warehouse_name?.trim() || 'By-Product Store',
        status: 'AVAILABLE',
        created_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'BYPRODUCT_LOT_CREATED',
      entity_type: 'byproduct_lot',
      entity_id: saved.id,
      new_values: {
        byproduct_code: saved.byproduct_code,
        byproduct_type: saved.byproduct_type,
        ownership_type: saved.ownership_type,
        original_quantity_kg: saved.original_quantity_kg,
      },
    });
    return saved;
  }

  async dispatchByProduct(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: DispatchByProductDto,
  ): Promise<ByProductLotEntity> {
    const lot = await this.byProductRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!lot) throw new NotFoundException('By-product lot not found');

    if (
      lot.ownership_type === 'CUSTOMER_OWNED_BYPRODUCT' &&
      dto.disposition === 'SOLD'
    ) {
      throw new BadRequestException(
        'Customer-owned by-products cannot be sold as company inventory; use SETTLED_TO_CUSTOMER',
      );
    }

    const available = Number(lot.current_quantity_kg);
    if (dto.quantity_kg > available) {
      throw new BadRequestException(
        `Dispatch quantity (${dto.quantity_kg} kg) exceeds available stock (${available} kg)`,
      );
    }

    const remaining = round2(available - dto.quantity_kg);
    lot.current_quantity_kg = remaining.toFixed(2);
    lot.status = remaining === 0 ? dto.disposition : 'AVAILABLE';
    if (dto.notes) lot.notes = dto.notes.trim();

    const saved = await this.byProductRepository.save(lot);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'BYPRODUCT_DISPATCHED',
      entity_type: 'byproduct_lot',
      entity_id: saved.id,
      new_values: {
        dispatched_kg: dto.quantity_kg,
        remaining_kg: saved.current_quantity_kg,
        disposition: dto.disposition,
        status: saved.status,
      },
    });
    return saved;
  }
}
