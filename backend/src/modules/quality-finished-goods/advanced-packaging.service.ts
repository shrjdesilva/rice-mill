import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { AuditService } from '../audit/audit.service.js';
import {
  FinishedGoodsLotEntity,
  FinishedGoodsMovementDirection,
  FinishedGoodsMovementType,
  FinishedGoodsStatus,
  FinishedGoodsStockMovementEntity,
} from './entities/quality-finished-goods.entity.js';
import {
  PackagingBagDesignEntity,
  PackagingBagSizeEntity,
  PackagingMaterialEntity,
  PackagingMaterialMovementEntity,
  PackingOrderEntity,
  PackingWeightCheckEntity,
  RepackingOrderEntity,
} from './entities/advanced-packaging.entity.js';
import {
  ApprovePackingOrderDto,
  CreateBagDesignDto,
  CreateBagSizeDto,
  CreatePackagingMaterialDto,
  CreatePackingOrderDto,
  CreateRepackingOrderDto,
  RecordMaterialMovementDto,
  RecordPackingOutputDto,
  RecordWeightCheckDto,
} from './dto/advanced-packaging.dto.js';

export const WEIGHT_COMPLIANCE_DISCLAIMER =
  'Internal QC weight check only — does not certify legal net-weight compliance under Sri Lankan Measurement Units, Standards and Services Department regulations.';

@Injectable()
export class AdvancedPackagingService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
    @InjectRepository(PackagingBagSizeEntity)
    private readonly bagSizeRepo: Repository<PackagingBagSizeEntity>,
    @InjectRepository(PackagingBagDesignEntity)
    private readonly bagDesignRepo: Repository<PackagingBagDesignEntity>,
    @InjectRepository(PackagingMaterialEntity)
    private readonly materialRepo: Repository<PackagingMaterialEntity>,
    @InjectRepository(PackagingMaterialMovementEntity)
    private readonly matMovementRepo: Repository<PackagingMaterialMovementEntity>,
    @InjectRepository(PackingOrderEntity)
    private readonly packingOrderRepo: Repository<PackingOrderEntity>,
    @InjectRepository(PackingWeightCheckEntity)
    private readonly weightCheckRepo: Repository<PackingWeightCheckEntity>,
    @InjectRepository(RepackingOrderEntity)
    private readonly repackingRepo: Repository<RepackingOrderEntity>,
    @InjectRepository(FinishedGoodsLotEntity)
    private readonly fgLotRepo: Repository<FinishedGoodsLotEntity>,
  ) {}

  // ==================== 1. Configurable Bag Sizes ====================

  async listBagSizes(companyId: string): Promise<PackagingBagSizeEntity[]> {
    return this.bagSizeRepo.find({
      where: { company_id: companyId },
      order: { weight_kg: 'ASC' },
    });
  }

  async seedDefaultBagSizes(companyId: string, userId: string): Promise<PackagingBagSizeEntity[]> {
    const defaults = [
      { code: 'BAG-5KG', label: '5 kg Bag', weight_kg: 5, underweight_tolerance_g: 0, overweight_tolerance_g: 50 },
      { code: 'BAG-25KG', label: '25 kg Bag', weight_kg: 25, underweight_tolerance_g: 0, overweight_tolerance_g: 100 },
    ];
    for (const d of defaults) {
      const exists = await this.bagSizeRepo.findOneBy({ company_id: companyId, code: d.code });
      if (!exists) {
        await this.bagSizeRepo.save(
          this.bagSizeRepo.create({
            company_id: companyId,
            code: d.code,
            label: d.label,
            weight_kg: d.weight_kg.toFixed(2),
            underweight_tolerance_g: d.underweight_tolerance_g.toFixed(2),
            overweight_tolerance_g: d.overweight_tolerance_g.toFixed(2),
            is_active: true,
            created_by: userId,
          }),
        );
      }
    }
    return this.listBagSizes(companyId);
  }

  async createBagSize(
    companyId: string,
    userId: string,
    dto: CreateBagSizeDto,
  ): Promise<PackagingBagSizeEntity> {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.bagSizeRepo.findOneBy({ company_id: companyId, code });
    if (existing) {
      throw new ConflictException(`Bag size code ${code} already exists`);
    }
    const entity = this.bagSizeRepo.create({
      company_id: companyId,
      code,
      label: dto.label.trim(),
      weight_kg: Number(dto.weight_kg).toFixed(2),
      underweight_tolerance_g: Number(dto.underweight_tolerance_g ?? 0).toFixed(2),
      overweight_tolerance_g: Number(dto.overweight_tolerance_g ?? 50).toFixed(2),
      is_active: true,
      created_by: userId,
    });
    return this.bagSizeRepo.save(entity);
  }

  // ==================== 2. Bag Designs & Types ====================

  async listBagDesigns(companyId: string): Promise<PackagingBagDesignEntity[]> {
    return this.bagDesignRepo.find({
      where: { company_id: companyId },
      order: { created_at: 'DESC' },
    });
  }

  async createBagDesign(
    companyId: string,
    userId: string,
    dto: CreateBagDesignDto,
  ): Promise<PackagingBagDesignEntity> {
    const bagSize = await this.bagSizeRepo.findOneBy({ id: dto.bag_size_id, company_id: companyId });
    if (!bagSize) throw new NotFoundException('Selected bag size not found');

    const count = await this.bagDesignRepo.count({ where: { company_id: companyId } });
    const designCode = `DSN-${String(count + 1).padStart(4, '0')}`;

    const entity = this.bagDesignRepo.create({
      company_id: companyId,
      design_code: designCode,
      brand_name: dto.brand_name.trim(),
      rice_product_name: dto.rice_product_name.trim(),
      bag_size_id: dto.bag_size_id,
      bag_material: dto.bag_material,
      design_name: dto.design_name.trim(),
      printing_version: dto.printing_version || 'v1.0',
      supplier_id: dto.supplier_id || null,
      supplier_name: dto.supplier_name || null,
      purchase_price_lkr: Number(dto.purchase_price_lkr).toFixed(2),
      barcode_format: dto.barcode_format || 'EAN13',
      is_active: true,
      created_by: userId,
    });
    return this.bagDesignRepo.save(entity);
  }

  // ==================== 3. Packaging Material Inventory ====================

  async listMaterials(companyId: string, millId?: string): Promise<PackagingMaterialEntity[]> {
    const where: Record<string, any> = { company_id: companyId };
    if (millId) where.mill_id = millId;
    return this.materialRepo.find({ where, order: { category: 'ASC', name: 'ASC' } });
  }

  async createMaterial(
    companyId: string,
    userId: string,
    dto: CreatePackagingMaterialDto,
  ): Promise<PackagingMaterialEntity> {
    const count = await this.materialRepo.count({
      where: { company_id: companyId, mill_id: dto.mill_id },
    });
    const code = `PKM-${String(count + 1).padStart(4, '0')}`;
    const opening = Number(dto.opening_stock_qty ?? 0);

    const saved = await this.materialRepo.save(
      this.materialRepo.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        material_code: code,
        name: dto.name.trim(),
        category: dto.category,
        bag_size_id: dto.bag_size_id || null,
        bag_design_id: dto.bag_design_id || null,
        unit_of_measure: dto.unit_of_measure || 'PCS',
        unit_cost_lkr: Number(dto.unit_cost_lkr).toFixed(2),
        current_stock_qty: opening.toFixed(2),
        reorder_level_qty: Number(dto.reorder_level_qty ?? 100).toFixed(2),
        is_active: true,
      }),
    );

    if (opening > 0) {
      await this.matMovementRepo.save(
        this.matMovementRepo.create({
          company_id: companyId,
          mill_id: dto.mill_id,
          material_id: saved.id,
          movement_type: 'RECEIPT',
          quantity: opening.toFixed(2),
          balance_after: opening.toFixed(2),
          notes: 'Opening packaging material stock',
          created_by: userId,
        }),
      );
    }

    return saved;
  }

  async recordMaterialMovement(
    companyId: string,
    materialId: string,
    userId: string,
    dto: RecordMaterialMovementDto,
  ): Promise<{ material: PackagingMaterialEntity; movement: PackagingMaterialMovementEntity }> {
    const material = await this.materialRepo.findOneBy({ id: materialId, company_id: companyId });
    if (!material) throw new NotFoundException('Packaging material not found');

    const current = Number(material.current_stock_qty);
    const qty = Number(dto.quantity);
    const isOut = dto.movement_type === 'ISSUE' || dto.movement_type === 'WASTAGE';
    const nextBalance = isOut ? current - qty : current + qty;

    if (nextBalance < 0) {
      throw new BadRequestException(
        `Insufficient packaging material stock (${material.name}: available ${current}, requested ${qty})`,
      );
    }

    material.current_stock_qty = nextBalance.toFixed(2);
    const updated = await this.materialRepo.save(material);

    const movement = await this.matMovementRepo.save(
      this.matMovementRepo.create({
        company_id: companyId,
        mill_id: material.mill_id,
        material_id: material.id,
        movement_type: dto.movement_type,
        quantity: qty.toFixed(2),
        balance_after: nextBalance.toFixed(2),
        notes: dto.notes || null,
        created_by: userId,
      }),
    );

    return { material: updated, movement };
  }

  // ==================== 4 & 5. Packing Production Orders ====================

  async listPackingOrders(companyId: string, millId?: string): Promise<PackingOrderEntity[]> {
    const where: Record<string, any> = { company_id: companyId };
    if (millId) where.mill_id = millId;
    return this.packingOrderRepo.find({ where, order: { created_at: 'DESC' }, take: 200 });
  }

  async createPackingOrder(
    companyId: string,
    userId: string,
    dto: CreatePackingOrderDto,
  ): Promise<PackingOrderEntity> {
    const sourceLot = await this.fgLotRepo.findOneBy({
      id: dto.source_finished_goods_lot_id,
      company_id: companyId,
    });
    if (!sourceLot) throw new NotFoundException('Source loose rice lot not found');
    if (sourceLot.status !== FinishedGoodsStatus.RELEASED) {
      throw new BadRequestException('Source rice lot must be QC RELEASED before packing');
    }
    if (Number(sourceLot.current_quantity_kg) < Number(dto.rice_input_kg)) {
      throw new BadRequestException(
        `Insufficient loose rice in lot ${sourceLot.lot_number}: available ${sourceLot.current_quantity_kg} kg, requested ${dto.rice_input_kg} kg`,
      );
    }

    const bagSize = await this.bagSizeRepo.findOneBy({ id: dto.bag_size_id, company_id: companyId });
    if (!bagSize || !bagSize.is_active) {
      throw new NotFoundException('Active bag size configuration not found');
    }

    const bagWeight = Number(bagSize.weight_kg);
    const inputKg = Number(dto.rice_input_kg);
    const expectedBags = Math.floor(inputKg / bagWeight);
    if (expectedBags <= 0) {
      throw new BadRequestException(
        `Rice input (${inputKg} kg) is less than one ${bagWeight} kg bag`,
      );
    }

    const count = await this.packingOrderRepo.count({ where: { company_id: companyId } });
    const orderNumber = `PKO-${String(count + 1).padStart(5, '0')}`;
    const today = new Date().toISOString().slice(0, 10);
    const batchTraceCode = `TRC-${today.replace(/-/g, '')}-${String(count + 1).padStart(4, '0')}`;

    const qrPayload = JSON.stringify({
      trace: batchTraceCode,
      order: orderNumber,
      paddy_batch: dto.source_paddy_batch_ref || null,
      production_batch: dto.source_production_batch_id || sourceLot.source_production_output_id,
      source_lot: sourceLot.lot_number,
      product: dto.rice_product_name,
      bag_size_kg: bagWeight,
      ownership: sourceLot.ownership_type,
      operator: dto.operator_name,
      date: today,
    });

    const order = this.packingOrderRepo.create({
      company_id: companyId,
      mill_id: dto.mill_id,
      order_number: orderNumber,
      source_finished_goods_lot_id: sourceLot.id,
      source_production_batch_id:
        dto.source_production_batch_id || sourceLot.source_production_output_id,
      source_paddy_batch_ref: dto.source_paddy_batch_ref || null,
      ownership_type: sourceLot.ownership_type,
      owner_reference: sourceLot.owner_reference,
      rice_product_name: dto.rice_product_name.trim(),
      brand_name: dto.brand_name?.trim() || sourceLot.brand_name || null,
      bag_size_id: bagSize.id,
      bag_size_kg: bagWeight.toFixed(2),
      bag_design_id: dto.bag_design_id || null,
      packaging_material_id: dto.packaging_material_id || null,
      rice_input_kg: inputKg.toFixed(2),
      expected_bags: expectedBags,
      actual_completed_bags: 0,
      actual_packed_weight_kg: '0.00',
      remaining_loose_rice_kg: inputKg.toFixed(2),
      damaged_bags: 0,
      material_wastage_qty: '0.00',
      packing_variance_kg: '0.00',
      variance_flagged: false,
      packing_line: dto.packing_line || 'LINE-1',
      operator_name: dto.operator_name.trim(),
      started_at: new Date(),
      status: 'IN_PROGRESS',
      batch_trace_code: batchTraceCode,
      qr_payload: qrPayload,
      created_by: userId,
      notes: dto.notes || null,
    });

    return this.packingOrderRepo.save(order);
  }

  async recordPackingOutput(
    companyId: string,
    orderId: string,
    dto: RecordPackingOutputDto,
  ): Promise<PackingOrderEntity> {
    const order = await this.packingOrderRepo.findOneBy({ id: orderId, company_id: companyId });
    if (!order) throw new NotFoundException('Packing order not found');
    if (order.status !== 'IN_PROGRESS' && order.status !== 'DRAFT') {
      throw new BadRequestException(`Cannot record output when packing order is ${order.status}`);
    }

    const bagWeight = Number(order.bag_size_kg);
    const inputKg = Number(order.rice_input_kg);
    const actualPackedKg = dto.actual_completed_bags * bagWeight;
    const remainingLoose = Number(
      dto.remaining_loose_rice_kg ?? Math.max(0, inputKg - actualPackedKg),
    );
    // Variance = Input - Actual Packed - Remaining Loose (never silently hidden as normal loss)
    const varianceKg = Number((inputKg - actualPackedKg - remainingLoose).toFixed(2));
    const varianceFlagged = Math.abs(varianceKg) > 0.01;

    order.actual_completed_bags = dto.actual_completed_bags;
    order.actual_packed_weight_kg = actualPackedKg.toFixed(2);
    order.remaining_loose_rice_kg = remainingLoose.toFixed(2);
    order.damaged_bags = dto.damaged_bags ?? 0;
    order.material_wastage_qty = Number(dto.material_wastage_qty ?? 0).toFixed(2);
    order.packing_variance_kg = varianceKg.toFixed(2);
    order.variance_flagged = varianceFlagged;
    order.completed_at = new Date();
    order.status = 'PENDING_APPROVAL';
    if (dto.notes) order.notes = dto.notes;

    return this.packingOrderRepo.save(order);
  }

  // ==================== 6. Weight Verification ====================

  async listWeightChecks(companyId: string, orderId: string) {
    const checks = await this.weightCheckRepo.find({
      where: { company_id: companyId, packing_order_id: orderId },
      order: { sample_number: 'ASC' },
    });
    return {
      disclaimer: WEIGHT_COMPLIANCE_DISCLAIMER,
      checks,
    };
  }

  async recordWeightCheck(
    companyId: string,
    orderId: string,
    userId: string,
    dto: RecordWeightCheckDto,
  ) {
    const order = await this.packingOrderRepo.findOneBy({ id: orderId, company_id: companyId });
    if (!order) throw new NotFoundException('Packing order not found');

    const bagSize = await this.bagSizeRepo.findOneBy({ id: order.bag_size_id });
    const targetKg = Number(order.bag_size_kg);
    const actualKg = Number(dto.actual_weight_kg);
    const deviationG = Number(((actualKg - targetKg) * 1000).toFixed(2));

    const underTol = Number(bagSize?.underweight_tolerance_g ?? 0);
    const overTol = Number(bagSize?.overweight_tolerance_g ?? 50);

    let status = 'PASS';
    if (dto.reject_package) {
      status = 'REJECTED';
    } else if (deviationG < -underTol) {
      status = 'UNDERWEIGHT_WARNING';
    } else if (deviationG > overTol) {
      status = 'OVERWEIGHT_WARNING';
    }

    const saved = await this.weightCheckRepo.save(
      this.weightCheckRepo.create({
        company_id: companyId,
        packing_order_id: order.id,
        sample_number: dto.sample_number,
        target_weight_kg: targetKg.toFixed(3),
        actual_weight_kg: actualKg.toFixed(3),
        deviation_g: deviationG.toFixed(2),
        status,
        supervisor_approved: status === 'PASS',
        notes: dto.notes || null,
        checked_by: userId,
      }),
    );

    return {
      disclaimer: WEIGHT_COMPLIANCE_DISCLAIMER,
      check: saved,
    };
  }

  // ==================== 7 & 8. Supervisor Approval & Transactional Finished Stock ====================

  async approvePackingOrder(
    companyId: string,
    orderId: string,
    approverUserId: string,
    dto: ApprovePackingOrderDto,
  ): Promise<{ order: PackingOrderEntity; outputLot: FinishedGoodsLotEntity }> {
    const order = await this.packingOrderRepo.findOneBy({ id: orderId, company_id: companyId });
    if (!order) throw new NotFoundException('Packing order not found');
    if (order.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(
        `Packing order must be PENDING_APPROVAL before approval (current: ${order.status})`,
      );
    }
    if (order.created_by === approverUserId) {
      throw new ForbiddenException(
        'Segregation of duties violation: packing operator/creator cannot self-approve finished stock',
      );
    }
    if (order.variance_flagged && !dto.acknowledge_variance) {
      throw new BadRequestException(
        `Packing variance of ${order.packing_variance_kg} kg is flagged. Supervisor must explicitly acknowledge variance before approval.`,
      );
    }

    // Reject approval if any unresolved underweight or rejected weight checks exist
    const failedChecks = await this.weightCheckRepo.find({
      where: { company_id: companyId, packing_order_id: order.id },
    });
    const blockingUnderweight = failedChecks.find(
      (c) => (c.status === 'UNDERWEIGHT_WARNING' || c.status === 'REJECTED') && !c.supervisor_approved,
    );
    if (blockingUnderweight) {
      throw new BadRequestException(
        `Cannot approve packing order: sample #${blockingUnderweight.sample_number} failed weight verification (${blockingUnderweight.status}, deviation ${blockingUnderweight.deviation_g} g)`,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const lotRepo = manager.getRepository(FinishedGoodsLotEntity);
      const fgMovRepo = manager.getRepository(FinishedGoodsStockMovementEntity);
      const matRepo = manager.getRepository(PackagingMaterialEntity);
      const matMovRepo = manager.getRepository(PackagingMaterialMovementEntity);
      const pkoRepo = manager.getRepository(PackingOrderEntity);

      // 1. Lock & deduct actual packed rice from source loose lot (supports partial & multi-bag-size packing!)
      const sourceLot = await lotRepo.findOne({
        where: { id: order.source_finished_goods_lot_id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!sourceLot) throw new NotFoundException('Source loose rice lot not found');

      const packedKg = Number(order.actual_packed_weight_kg);
      const currentSourceKg = Number(sourceLot.current_quantity_kg);
      if (currentSourceKg < packedKg) {
        throw new BadRequestException(
          `Insufficient loose rice remaining in ${sourceLot.lot_number} (${currentSourceKg} kg < ${packedKg} kg)`,
        );
      }

      const nextSourceKg = Number((currentSourceKg - packedKg).toFixed(2));
      sourceLot.current_quantity_kg = nextSourceKg.toFixed(2);
      await lotRepo.save(sourceLot);

      await fgMovRepo.save(
        fgMovRepo.create({
          id: randomUUID(),
          finished_goods_lot_id: sourceLot.id,
          company_id: companyId,
          mill_id: order.mill_id,
          ownership_type: sourceLot.ownership_type,
          owner_reference: sourceLot.owner_reference,
          movement_type: FinishedGoodsMovementType.PACKAGING_INPUT,
          direction: FinishedGoodsMovementDirection.OUT,
          quantity_kg: packedKg.toFixed(2),
          balance_after_kg: nextSourceKg.toFixed(2),
          from_location: sourceLot.warehouse_name,
          to_location: order.packing_line,
          source_transaction: order.order_number,
          notes: `Packing order ${order.order_number} (${order.actual_completed_bags} x ${order.bag_size_kg} kg)`,
          created_by: approverUserId,
        }),
      );

      // 2. Deduct packaging materials (completed bags + damaged bags + wastage)
      let totalPkgCost = 0;
      if (order.packaging_material_id) {
        const material = await matRepo.findOne({
          where: { id: order.packaging_material_id, company_id: companyId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!material) throw new NotFoundException('Linked packaging material not found');

        const usedBags = order.actual_completed_bags;
        const damagedAndWaste = order.damaged_bags + Number(order.material_wastage_qty);
        const totalRequired = usedBags + damagedAndWaste;
        const availableMat = Number(material.current_stock_qty);
        if (availableMat < totalRequired) {
          throw new BadRequestException(
            `Insufficient packaging material stock (${material.name}: available ${availableMat}, required ${totalRequired})`,
          );
        }

        const afterIssue = Number((availableMat - usedBags).toFixed(2));
        await matMovRepo.save(
          matMovRepo.create({
            company_id: companyId,
            mill_id: order.mill_id,
            material_id: material.id,
            movement_type: 'ISSUE',
            quantity: usedBags.toFixed(2),
            balance_after: afterIssue.toFixed(2),
            reference_id: order.id,
            notes: `Issued for ${order.order_number}`,
            created_by: approverUserId,
          }),
        );

        let finalMatBal = afterIssue;
        if (damagedAndWaste > 0) {
          finalMatBal = Number((afterIssue - damagedAndWaste).toFixed(2));
          await matMovRepo.save(
            matMovRepo.create({
              company_id: companyId,
              mill_id: order.mill_id,
              material_id: material.id,
              movement_type: 'WASTAGE',
              quantity: damagedAndWaste.toFixed(2),
              balance_after: finalMatBal.toFixed(2),
              reference_id: order.id,
              notes: `Damaged bags (${order.damaged_bags}) & wastage for ${order.order_number}`,
              created_by: approverUserId,
            }),
          );
        }

        material.current_stock_qty = finalMatBal.toFixed(2);
        await matRepo.save(material);
        totalPkgCost = totalRequired * Number(material.unit_cost_lkr);
      }

      // 3. Create packed Finished Goods Lot preserving exact ownership & traceability
      const lotSuffix = randomUUID().slice(0, 6).toUpperCase();
      const outputLot = await lotRepo.save(
        lotRepo.create({
          lot_number: `PKG-${order.order_number}-${lotSuffix}`,
          barcode: order.batch_trace_code,
          company_id: companyId,
          mill_id: order.mill_id,
          source_production_output_id: sourceLot.source_production_output_id,
          source_finished_goods_lot_id: sourceLot.id,
          ownership_type: sourceLot.ownership_type,
          owner_reference: sourceLot.owner_reference,
          warehouse_name: sourceLot.warehouse_name,
          product_sku: order.rice_product_name,
          brand_name: order.brand_name,
          original_quantity_kg: packedKg.toFixed(2),
          current_quantity_kg: packedKg.toFixed(2),
          quality_grade: sourceLot.quality_grade,
          status: FinishedGoodsStatus.RELEASED,
          package_count: order.actual_completed_bags,
          package_size_kg: order.bag_size_kg,
          created_by: approverUserId,
          notes: `Trace: ${order.batch_trace_code} | Line: ${order.packing_line} | Op: ${order.operator_name}`,
        }),
      );

      await fgMovRepo.save(
        fgMovRepo.create({
          id: randomUUID(),
          finished_goods_lot_id: outputLot.id,
          company_id: companyId,
          mill_id: order.mill_id,
          ownership_type: outputLot.ownership_type,
          owner_reference: outputLot.owner_reference,
          movement_type: FinishedGoodsMovementType.PACKAGING_OUTPUT,
          direction: FinishedGoodsMovementDirection.IN,
          quantity_kg: packedKg.toFixed(2),
          balance_after_kg: packedKg.toFixed(2),
          from_location: order.packing_line,
          to_location: outputLot.warehouse_name,
          source_transaction: order.order_number,
          related_lot_id: sourceLot.id,
          notes: `Approved packing order ${order.order_number} (trace ${order.batch_trace_code})`,
          created_by: approverUserId,
        }),
      );

      order.status = 'APPROVED';
      order.supervisor_id = approverUserId;
      order.approved_by = approverUserId;
      order.approved_at = new Date();
      order.output_finished_goods_lot_id = outputLot.id;
      order.packaging_cost_lkr = totalPkgCost.toFixed(2);
      order.cost_per_kg_lkr = packedKg > 0 ? (totalPkgCost / packedKg).toFixed(4) : '0.0000';
      const savedOrder = await pkoRepo.save(order);

      await this.auditService.logAction({
        user_id: approverUserId,
        action: 'approve_packing_order',
        entity_type: 'PackingOrder',
        entity_id: savedOrder.id,
        new_values: {
          order_number: savedOrder.order_number,
          batch_trace_code: savedOrder.batch_trace_code,
          output_lot_id: outputLot.id,
          actual_completed_bags: savedOrder.actual_completed_bags,
          bag_size_kg: savedOrder.bag_size_kg,
          ownership_type: savedOrder.ownership_type,
          packing_variance_kg: savedOrder.packing_variance_kg,
        },
        reason: dto.notes || 'Supervisor approved packing order and posted finished goods stock',
      });

      return { order: savedOrder, outputLot };
    });
  }

  // ==================== 9. Repacking & Damaged Bags ====================

  async listRepackingOrders(companyId: string, millId?: string): Promise<RepackingOrderEntity[]> {
    const where: Record<string, any> = { company_id: companyId };
    if (millId) where.mill_id = millId;
    return this.repackingRepo.find({ where, order: { created_at: 'DESC' }, take: 100 });
  }

  async createRepackingOrder(
    companyId: string,
    userId: string,
    dto: CreateRepackingOrderDto,
  ): Promise<RepackingOrderEntity> {
    const packedLot = await this.fgLotRepo.findOneBy({
      id: dto.source_packed_lot_id,
      company_id: companyId,
    });
    if (!packedLot) throw new NotFoundException('Source packed finished goods lot not found');

    const origOrder = await this.packingOrderRepo.findOneBy({
      output_finished_goods_lot_id: packedLot.id,
      company_id: companyId,
    });

    const originalTraceCode = origOrder?.batch_trace_code || packedLot.barcode;
    const count = await this.repackingRepo.count({ where: { company_id: companyId } });
    const repackNumber = `RPK-${String(count + 1).padStart(5, '0')}`;

    let computedCost = Number(dto.repacking_cost_lkr ?? 0);

    // Deduct replacement bags if material is specified
    if (dto.replacement_material_id && dto.repacked_bags_count > 0) {
      const mat = await this.materialRepo.findOneBy({
        id: dto.replacement_material_id,
        company_id: companyId,
      });
      if (!mat) throw new NotFoundException('Replacement packaging material not found');
      const avail = Number(mat.current_stock_qty);
      if (avail < dto.repacked_bags_count) {
        throw new BadRequestException(
          `Insufficient replacement bags (${mat.name}: available ${avail}, needed ${dto.repacked_bags_count})`,
        );
      }
      const nextBal = Number((avail - dto.repacked_bags_count).toFixed(2));
      mat.current_stock_qty = nextBal.toFixed(2);
      await this.materialRepo.save(mat);
      await this.matMovementRepo.save(
        this.matMovementRepo.create({
          company_id: companyId,
          mill_id: dto.mill_id,
          material_id: mat.id,
          movement_type: 'REPACK_ISSUE',
          quantity: dto.repacked_bags_count.toFixed(2),
          balance_after: nextBal.toFixed(2),
          notes: `Repacking ${repackNumber} (trace ${originalTraceCode})`,
          created_by: userId,
        }),
      );
      if (computedCost === 0) {
        computedCost = dto.repacked_bags_count * Number(mat.unit_cost_lkr);
      }
    }

    const saved = await this.repackingRepo.save(
      this.repackingRepo.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        repack_number: repackNumber,
        source_packed_lot_id: packedLot.id,
        original_packing_order_id: origOrder?.id || null,
        original_batch_trace_code: originalTraceCode,
        action_type: dto.action_type,
        damaged_bags_count: dto.damaged_bags_count,
        repacked_bags_count: dto.repacked_bags_count,
        target_bag_size_id: dto.target_bag_size_id || null,
        replacement_material_id: dto.replacement_material_id || null,
        qc_status: dto.qc_status || 'PASSED',
        repacking_cost_lkr: computedCost.toFixed(2),
        reason: dto.reason,
        approved_by: userId,
        created_by: userId,
      }),
    );

    await this.auditService.logAction({
      user_id: userId,
      action: 'repack_damaged_bags',
      entity_type: 'RepackingOrder',
      entity_id: saved.id,
      new_values: {
        repack_number: saved.repack_number,
        source_packed_lot_id: packedLot.id,
        original_batch_trace_code: originalTraceCode,
        action_type: saved.action_type,
        damaged_bags_count: saved.damaged_bags_count,
        repacked_bags_count: saved.repacked_bags_count,
        repacking_cost_lkr: saved.repacking_cost_lkr,
      },
      reason: dto.reason,
    });

    return saved;
  }

  // ==================== 10. Packaging Reports ====================

  async getPackagingReports(companyId: string, millId?: string) {
    const where: Record<string, any> = { company_id: companyId };
    if (millId) where.mill_id = millId;

    const [orders, materials, repacks] = await Promise.all([
      this.packingOrderRepo.find({ where, order: { created_at: 'DESC' } }),
      this.materialRepo.find({ where }),
      this.repackingRepo.find({ where }),
    ]);

    const approved = orders.filter((o) => o.status === 'APPROVED');

    const byBagSize: Record<string, { bags: number; weight_kg: number; orders: number }> = {};
    const byProduct: Record<string, { bags: number; weight_kg: number; cost_lkr: number }> = {};
    const byLine: Record<string, { orders: number; bags: number; damaged_bags: number }> = {};
    const byOperator: Record<string, { orders: number; bags: number; damaged_bags: number }> = {};
    const daily: Record<string, { orders: number; bags: number; weight_kg: number }> = {};

    let totalPackedKg = 0;
    let totalBags = 0;
    let totalDamagedBags = 0;
    let totalCostLkr = 0;
    let totalVarianceKg = 0;

    for (const o of approved) {
      const sizeKey = `${Number(o.bag_size_kg)} kg`;
      const wt = Number(o.actual_packed_weight_kg);
      const cost = Number(o.packaging_cost_lkr);
      const dayKey = new Date(o.completed_at || o.created_at).toISOString().slice(0, 10);

      totalPackedKg += wt;
      totalBags += o.actual_completed_bags;
      totalDamagedBags += o.damaged_bags;
      totalCostLkr += cost;
      totalVarianceKg += Number(o.packing_variance_kg);

      byBagSize[sizeKey] = {
        bags: (byBagSize[sizeKey]?.bags || 0) + o.actual_completed_bags,
        weight_kg: Number(((byBagSize[sizeKey]?.weight_kg || 0) + wt).toFixed(2)),
        orders: (byBagSize[sizeKey]?.orders || 0) + 1,
      };
      byProduct[o.rice_product_name] = {
        bags: (byProduct[o.rice_product_name]?.bags || 0) + o.actual_completed_bags,
        weight_kg: Number(((byProduct[o.rice_product_name]?.weight_kg || 0) + wt).toFixed(2)),
        cost_lkr: Number(((byProduct[o.rice_product_name]?.cost_lkr || 0) + cost).toFixed(2)),
      };
      byLine[o.packing_line] = {
        orders: (byLine[o.packing_line]?.orders || 0) + 1,
        bags: (byLine[o.packing_line]?.bags || 0) + o.actual_completed_bags,
        damaged_bags: (byLine[o.packing_line]?.damaged_bags || 0) + o.damaged_bags,
      };
      byOperator[o.operator_name] = {
        orders: (byOperator[o.operator_name]?.orders || 0) + 1,
        bags: (byOperator[o.operator_name]?.bags || 0) + o.actual_completed_bags,
        damaged_bags: (byOperator[o.operator_name]?.damaged_bags || 0) + o.damaged_bags,
      };
      daily[dayKey] = {
        orders: (daily[dayKey]?.orders || 0) + 1,
        bags: (daily[dayKey]?.bags || 0) + o.actual_completed_bags,
        weight_kg: Number(((daily[dayKey]?.weight_kg || 0) + wt).toFixed(2)),
      };
    }

    return {
      summary: {
        total_orders: orders.length,
        approved_orders: approved.length,
        total_bags_produced: totalBags,
        total_packed_kg: Number(totalPackedKg.toFixed(2)),
        total_damaged_bags: totalDamagedBags,
        total_packaging_cost_lkr: Number(totalCostLkr.toFixed(2)),
        avg_cost_per_kg_lkr: totalPackedKg > 0 ? Number((totalCostLkr / totalPackedKg).toFixed(4)) : 0,
        total_variance_kg: Number(totalVarianceKg.toFixed(2)),
        repacking_count: repacks.length,
      },
      by_bag_size: byBagSize,
      by_product: byProduct,
      by_packing_line: byLine,
      by_operator: byOperator,
      daily_packing: daily,
      material_balances: materials.map((m) => ({
        id: m.id,
        material_code: m.material_code,
        name: m.name,
        category: m.category,
        current_stock_qty: Number(m.current_stock_qty),
        reorder_level_qty: Number(m.reorder_level_qty),
        low_stock: Number(m.current_stock_qty) <= Number(m.reorder_level_qty),
      })),
    };
  }
}
