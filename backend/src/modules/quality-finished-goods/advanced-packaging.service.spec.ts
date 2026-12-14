import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  AdvancedPackagingService,
  WEIGHT_COMPLIANCE_DISCLAIMER,
} from './advanced-packaging.service.js';
import {
  FinishedGoodsLotEntity,
  FinishedGoodsStatus,
  FinishedGoodsStockMovementEntity,
} from './entities/quality-finished-goods.entity.js';
import {
  PackagingMaterialEntity,
  PackagingMaterialMovementEntity,
  PackingOrderEntity,
} from './entities/advanced-packaging.entity.js';
import { OwnershipType } from '../inventory-production/entities/inventory-production.entity.js';

function createMockRepo() {
  return {
    find: vi.fn(async () => []),
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    count: vi.fn(async () => 0),
    create: vi.fn((data: any) => ({ ...data })),
    save: vi.fn(async (data: any) => ({ id: data.id || 'mock-id', ...data })),
  };
}

describe('AdvancedPackagingService (M24 – All 10 Mandatory Acceptance Tests)', () => {
  let service: AdvancedPackagingService;
  let auditService: { logAction: ReturnType<typeof vi.fn> };
  let bagSizeRepo: ReturnType<typeof createMockRepo>;
  let bagDesignRepo: ReturnType<typeof createMockRepo>;
  let materialRepo: ReturnType<typeof createMockRepo>;
  let matMovementRepo: ReturnType<typeof createMockRepo>;
  let packingOrderRepo: ReturnType<typeof createMockRepo>;
  let weightCheckRepo: ReturnType<typeof createMockRepo>;
  let repackingRepo: ReturnType<typeof createMockRepo>;
  let fgLotRepo: ReturnType<typeof createMockRepo>;
  let fgMovementRepo: ReturnType<typeof createMockRepo>;
  let dataSource: any;

  const baseSourceLot = () => ({
    id: 'lot-loose-1',
    lot_number: 'FG-LOOSE-001',
    barcode: 'BC-LOOSE-001',
    company_id: 'comp-1',
    mill_id: 'mill-1',
    source_production_output_id: 'prod-out-1',
    ownership_type: OwnershipType.COMPANY_OWNED,
    owner_reference: null,
    warehouse_name: 'Main Rice Warehouse',
    brand_name: 'Araliya Gold',
    original_quantity_kg: '1000.00',
    current_quantity_kg: '1000.00',
    quality_grade: 'GRADE_A',
    status: FinishedGoodsStatus.RELEASED,
  });

  const bag5kg = {
    id: 'size-5kg',
    company_id: 'comp-1',
    code: 'BAG-5KG',
    label: '5 kg Bag',
    weight_kg: '5.00',
    underweight_tolerance_g: '0.00',
    overweight_tolerance_g: '50.00',
    is_active: true,
  };

  const bag25kg = {
    id: 'size-25kg',
    company_id: 'comp-1',
    code: 'BAG-25KG',
    label: '25 kg Bag',
    weight_kg: '25.00',
    underweight_tolerance_g: '0.00',
    overweight_tolerance_g: '100.00',
    is_active: true,
  };

  beforeEach(() => {
    auditService = { logAction: vi.fn(async () => ({})) };
    bagSizeRepo = createMockRepo();
    bagDesignRepo = createMockRepo();
    materialRepo = createMockRepo();
    matMovementRepo = createMockRepo();
    packingOrderRepo = createMockRepo();
    weightCheckRepo = createMockRepo();
    repackingRepo = createMockRepo();
    fgLotRepo = createMockRepo();
    fgMovementRepo = createMockRepo();

    dataSource = {
      transaction: vi.fn(async (cb: any) =>
        cb({
          getRepository: (entity: any) => {
            if (entity === FinishedGoodsLotEntity) return fgLotRepo;
            if (entity === FinishedGoodsStockMovementEntity) return fgMovementRepo;
            if (entity === PackagingMaterialEntity) return materialRepo;
            if (entity === PackagingMaterialMovementEntity) return matMovementRepo;
            if (entity === PackingOrderEntity) return packingOrderRepo;
            return createMockRepo();
          },
        }),
      ),
    };

    service = new AdvancedPackagingService(
      dataSource,
      auditService as any,
      bagSizeRepo as any,
      bagDesignRepo as any,
      materialRepo as any,
      matMovementRepo as any,
      packingOrderRepo as any,
      weightCheckRepo as any,
      repackingRepo as any,
      fgLotRepo as any,
    );
  });

  it('1. Packing 1,000 kg into 5 kg bags automatically calculates 200 expected bags', async () => {
    fgLotRepo.findOneBy.mockResolvedValue(baseSourceLot());
    bagSizeRepo.findOneBy.mockResolvedValue(bag5kg);

    const order = await service.createPackingOrder('comp-1', 'op-1', {
      mill_id: 'mill-1',
      source_finished_goods_lot_id: 'lot-loose-1',
      rice_product_name: 'Keeri Samba 5kg',
      bag_size_id: 'size-5kg',
      rice_input_kg: 1000,
      operator_name: 'Nimal Perera',
    });

    expect(order.expected_bags).toBe(200);
    expect(order.bag_size_kg).toBe('5.00');
    expect(order.status).toBe('IN_PROGRESS');
    expect(order.output_finished_goods_lot_id).toBeUndefined();
  });

  it('2. Packing 1,000 kg into 25 kg bags automatically calculates 40 expected bags', async () => {
    fgLotRepo.findOneBy.mockResolvedValue(baseSourceLot());
    bagSizeRepo.findOneBy.mockResolvedValue(bag25kg);

    const order = await service.createPackingOrder('comp-1', 'op-1', {
      mill_id: 'mill-1',
      source_finished_goods_lot_id: 'lot-loose-1',
      rice_product_name: 'Nadu Bulk 25kg',
      bag_size_id: 'size-25kg',
      rice_input_kg: 1000,
      operator_name: 'Kamal Silva',
    });

    expect(order.expected_bags).toBe(40);
    expect(order.bag_size_kg).toBe('25.00');
  });

  it('3. Partial packing leaves remaining loose rice intact without false variance', async () => {
    const order = {
      id: 'pko-1',
      company_id: 'comp-1',
      bag_size_kg: '5.00',
      rice_input_kg: '1000.00',
      status: 'IN_PROGRESS',
    };
    packingOrderRepo.findOneBy.mockResolvedValue(order);

    const updated = await service.recordPackingOutput('comp-1', 'pko-1', {
      actual_completed_bags: 120,
      remaining_loose_rice_kg: 400,
      damaged_bags: 0,
    });

    expect(updated.actual_packed_weight_kg).toBe('600.00');
    expect(updated.remaining_loose_rice_kg).toBe('400.00');
    expect(updated.packing_variance_kg).toBe('0.00');
    expect(updated.variance_flagged).toBe(false);
    expect(updated.status).toBe('PENDING_APPROVAL');
  });

  it('4. Multiple bag sizes (5 kg and 25 kg) can be packed from one source loose rice lot', async () => {
    const sharedLot = baseSourceLot();
    fgLotRepo.findOneBy.mockResolvedValue(sharedLot);

    // Order A: 500 kg -> 100 x 5 kg bags
    bagSizeRepo.findOneBy.mockResolvedValueOnce(bag5kg);
    const order5 = await service.createPackingOrder('comp-1', 'op-1', {
      mill_id: 'mill-1',
      source_finished_goods_lot_id: sharedLot.id,
      rice_product_name: 'Keeri Samba 5kg',
      bag_size_id: 'size-5kg',
      rice_input_kg: 500,
      operator_name: 'Nimal',
    });
    expect(order5.expected_bags).toBe(100);

    // Order B: 500 kg -> 20 x 25 kg bags from same source lot
    bagSizeRepo.findOneBy.mockResolvedValueOnce(bag25kg);
    const order25 = await service.createPackingOrder('comp-1', 'op-1', {
      mill_id: 'mill-1',
      source_finished_goods_lot_id: sharedLot.id,
      rice_product_name: 'Keeri Samba 25kg',
      bag_size_id: 'size-25kg',
      rice_input_kg: 500,
      operator_name: 'Nimal',
    });
    expect(order25.expected_bags).toBe(20);
    expect(order5.source_finished_goods_lot_id).toBe(order25.source_finished_goods_lot_id);
  });

  it('5. Packaging material stock deduction deducts completed bags plus damaged bags with ledger entries', async () => {
    const sourceLot = baseSourceLot();
    const material = {
      id: 'mat-5kg',
      company_id: 'comp-1',
      mill_id: 'mill-1',
      name: 'Empty 5kg Printed Bags',
      unit_cost_lkr: '45.00',
      current_stock_qty: '500.00',
    };
    const pendingOrder = {
      id: 'pko-1',
      company_id: 'comp-1',
      mill_id: 'mill-1',
      order_number: 'PKO-00001',
      source_finished_goods_lot_id: sourceLot.id,
      ownership_type: OwnershipType.COMPANY_OWNED,
      owner_reference: null,
      rice_product_name: 'Keeri Samba 5kg',
      brand_name: 'Araliya Gold',
      bag_size_id: 'size-5kg',
      bag_size_kg: '5.00',
      packaging_material_id: material.id,
      rice_input_kg: '1000.00',
      actual_completed_bags: 200,
      actual_packed_weight_kg: '1000.00',
      remaining_loose_rice_kg: '0.00',
      damaged_bags: 3,
      material_wastage_qty: '0.00',
      packing_variance_kg: '0.00',
      variance_flagged: false,
      packing_line: 'LINE-1',
      operator_name: 'Nimal',
      batch_trace_code: 'TRC-20261214-0001',
      status: 'PENDING_APPROVAL',
      created_by: 'op-1',
    };

    packingOrderRepo.findOneBy.mockResolvedValue(pendingOrder);
    weightCheckRepo.find.mockResolvedValue([]);
    fgLotRepo.findOne.mockResolvedValue(sourceLot);
    materialRepo.findOne.mockResolvedValue(material);

    const res = await service.approvePackingOrder('comp-1', 'pko-1', 'sup-2', {});

    // 500 - 200 (ISSUE) - 3 (WASTAGE) = 297
    expect(material.current_stock_qty).toBe('297.00');
    expect(matMovementRepo.save).toHaveBeenCalledTimes(2);
    expect(res.order.packaging_cost_lkr).toBe('9135.00'); // 203 * 45
  });

  it('6. Damaged bag recording & shortages flag packing variance and require supervisor acknowledgement', async () => {
    const order = {
      id: 'pko-var',
      company_id: 'comp-1',
      bag_size_kg: '5.00',
      rice_input_kg: '1000.00',
      status: 'IN_PROGRESS',
      created_by: 'op-1',
    };
    packingOrderRepo.findOneBy.mockResolvedValue(order);

    const recorded = await service.recordPackingOutput('comp-1', 'pko-var', {
      actual_completed_bags: 198, // 990 kg
      remaining_loose_rice_kg: 0, // 10 kg unexplained shortage!
      damaged_bags: 4,
    });

    expect(recorded.damaged_bags).toBe(4);
    expect(recorded.packing_variance_kg).toBe('10.00');
    expect(recorded.variance_flagged).toBe(true);

    // Supervisor cannot blindly approve without acknowledging variance
    packingOrderRepo.findOneBy.mockResolvedValue(recorded);
    await expect(
      service.approvePackingOrder('comp-1', 'pko-var', 'sup-2', {}),
    ).rejects.toThrow(BadRequestException);
  });

  it('7. Underweight check raises UNDERWEIGHT_WARNING with legal disclaimer and blocks approval', async () => {
    const order = {
      id: 'pko-uw',
      company_id: 'comp-1',
      bag_size_id: 'size-5kg',
      bag_size_kg: '5.00',
      status: 'PENDING_APPROVAL',
      variance_flagged: false,
      created_by: 'op-1',
    };
    packingOrderRepo.findOneBy.mockResolvedValue(order);
    bagSizeRepo.findOneBy.mockResolvedValue(bag5kg);

    const checkRes = await service.recordWeightCheck('comp-1', 'pko-uw', 'qc-1', {
      sample_number: 1,
      actual_weight_kg: 4.92, // 80g underweight!
    });

    expect(checkRes.disclaimer).toBe(WEIGHT_COMPLIANCE_DISCLAIMER);
    expect(checkRes.check.status).toBe('UNDERWEIGHT_WARNING');
    expect(checkRes.check.deviation_g).toBe('-80.00');
    expect(checkRes.check.supervisor_approved).toBe(false);

    weightCheckRepo.find.mockResolvedValue([checkRes.check]);
    await expect(
      service.approvePackingOrder('comp-1', 'pko-uw', 'sup-2', {}),
    ).rejects.toThrow(BadRequestException);
  });

  it('8. Finished stock creation enforces SoD and preserves source ownership (Customer-Owned stays Customer-Owned)', async () => {
    const customerLot = {
      ...baseSourceLot(),
      ownership_type: OwnershipType.CUSTOMER_OWNED,
      owner_reference: 'CUST-SILVA-09',
    };
    const pendingOrder = {
      id: 'pko-cust',
      company_id: 'comp-1',
      mill_id: 'mill-1',
      order_number: 'PKO-00009',
      source_finished_goods_lot_id: customerLot.id,
      ownership_type: OwnershipType.CUSTOMER_OWNED,
      owner_reference: 'CUST-SILVA-09',
      rice_product_name: 'Custom Milled Samba 25kg',
      brand_name: null,
      bag_size_id: 'size-25kg',
      bag_size_kg: '25.00',
      packaging_material_id: null,
      rice_input_kg: '1000.00',
      actual_completed_bags: 40,
      actual_packed_weight_kg: '1000.00',
      remaining_loose_rice_kg: '0.00',
      damaged_bags: 0,
      material_wastage_qty: '0.00',
      packing_variance_kg: '0.00',
      variance_flagged: false,
      packing_line: 'LINE-2',
      operator_name: 'Sunil',
      batch_trace_code: 'TRC-20261214-0009',
      status: 'PENDING_APPROVAL',
      created_by: 'op-1',
    };

    packingOrderRepo.findOneBy.mockResolvedValue(pendingOrder);
    weightCheckRepo.find.mockResolvedValue([]);
    fgLotRepo.findOne.mockResolvedValue(customerLot);

    // Self-approval blocked (SoD)
    await expect(
      service.approvePackingOrder('comp-1', 'pko-cust', 'op-1', {}),
    ).rejects.toThrow(ForbiddenException);

    // Supervisor approves -> creates packed lot with preserved CUSTOMER_OWNED ownership
    const result = await service.approvePackingOrder('comp-1', 'pko-cust', 'sup-2', {});
    expect(result.outputLot.ownership_type).toBe(OwnershipType.CUSTOMER_OWNED);
    expect(result.outputLot.owner_reference).toBe('CUST-SILVA-09');
    expect(result.outputLot.package_count).toBe(40);
    expect(result.outputLot.package_size_kg).toBe('25.00');
    expect(customerLot.current_quantity_kg).toBe('0.00');
  });

  it('9. Batch traceability embeds paddy batch, production batch, product, bag size & operator in QR payload', async () => {
    fgLotRepo.findOneBy.mockResolvedValue(baseSourceLot());
    bagSizeRepo.findOneBy.mockResolvedValue(bag5kg);

    const order = await service.createPackingOrder('comp-1', 'op-1', {
      mill_id: 'mill-1',
      source_finished_goods_lot_id: 'lot-loose-1',
      source_production_batch_id: 'batch-uuid-77',
      source_paddy_batch_ref: 'PADDY-LOT-2026-088',
      rice_product_name: 'Araliya Keeri Samba 5kg',
      bag_size_id: 'size-5kg',
      rice_input_kg: 500,
      operator_name: 'Ruwan Bandara',
    });

    expect(order.batch_trace_code).toMatch(/^TRC-\d{8}-\d{4}$/);
    const qr = JSON.parse(order.qr_payload!);
    expect(qr.paddy_batch).toBe('PADDY-LOT-2026-088');
    expect(qr.production_batch).toBe('batch-uuid-77');
    expect(qr.product).toBe('Araliya Keeri Samba 5kg');
    expect(qr.bag_size_kg).toBe(5);
    expect(qr.operator).toBe('Ruwan Bandara');
  });

  it('10. Repacking damaged bags preserves original batch traceability and writes audit history', async () => {
    const packedLot = {
      ...baseSourceLot(),
      id: 'lot-packed-5',
      barcode: 'TRC-20261214-0001',
    };
    const replacementMat = {
      id: 'mat-5kg',
      company_id: 'comp-1',
      name: 'Empty 5kg Printed Bags',
      unit_cost_lkr: '45.00',
      current_stock_qty: '100.00',
    };

    fgLotRepo.findOneBy.mockResolvedValue(packedLot);
    packingOrderRepo.findOneBy.mockResolvedValue({
      id: 'pko-1',
      batch_trace_code: 'TRC-20261214-0001',
    });
    materialRepo.findOneBy.mockResolvedValue(replacementMat);

    const repack = await service.createRepackingOrder('comp-1', 'sup-2', {
      mill_id: 'mill-1',
      source_packed_lot_id: 'lot-packed-5',
      action_type: 'BAG_REPLACEMENT',
      damaged_bags_count: 5,
      repacked_bags_count: 5,
      replacement_material_id: 'mat-5kg',
      reason: 'Forklift tear during warehouse stacking',
    });

    expect(repack.repack_number).toBe('RPK-00001');
    expect(repack.original_batch_trace_code).toBe('TRC-20261214-0001');
    expect(repack.repacking_cost_lkr).toBe('225.00'); // 5 * 45
    expect(replacementMat.current_stock_qty).toBe('95.00');
    expect(auditService.logAction).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'repack_damaged_bags',
        entity_type: 'RepackingOrder',
      }),
    );
  });
});
