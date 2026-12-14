import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BatchStatus,
  OwnershipType,
  OutputType,
  ProductionBatchEntity,
  ProductionOutputEntity,
} from '../inventory-production/entities/inventory-production.entity.js';
import {
  FinishedGoodsLotEntity,
  FinishedGoodsMovementDirection,
  FinishedGoodsMovementType,
  FinishedGoodsStatus,
  FinishedGoodsStockMovementEntity,
} from './entities/quality-finished-goods.entity.js';
import { QualityFinishedGoodsService } from './quality-finished-goods.service.js';

describe('QualityFinishedGoodsService', () => {
  let service: QualityFinishedGoodsService;
  let manager: any;
  let dataSource: any;
  let lotRepo: any;
  let packagingRunRepo: any;
  let auditService: any;
  let savedRecords: Array<{ entity: any; value: any }>;

  const companyId = '11111111-1111-1111-1111-111111111111';
  const millId = '22222222-2222-2222-2222-222222222222';
  const userId = '33333333-3333-3333-3333-333333333333';

  beforeEach(() => {
    savedRecords = [];
    let generatedId = 0;
    manager = {
      create: vi.fn((_entity, values) => ({ ...values })),
      save: vi.fn(async (entity, value) => {
        const saved = {
          ...value,
          id: value.id ?? `${entity.name}-${++generatedId}`,
        };
        savedRecords.push({ entity, value: saved });
        return saved;
      }),
      findOne: vi.fn(),
      createQueryBuilder: vi.fn(),
    };
    dataSource = {
      transaction: vi.fn((callback) => callback(manager)),
    };
    lotRepo = {};
    packagingRunRepo = {};
    auditService = { logAction: vi.fn().mockResolvedValue({}) };

    service = new QualityFinishedGoodsService(
      dataSource,
      lotRepo,
      packagingRunRepo,
      auditService,
    );
  });

  it('creates a quarantined lot only within its completed output allocation', async () => {
    const output = {
      id: 'output-1',
      production_batch_id: 'batch-1',
      output_type: OutputType.WHOLE_RICE,
      ownership_type: OwnershipType.COMPANY_OWNED_RICE,
      quantity_kg: '100.00',
      quality_grade: 'GRADE_A',
      target_warehouse: 'Mill Warehouse',
    } as ProductionOutputEntity;
    const batch = {
      id: 'batch-1',
      company_id: companyId,
      mill_id: millId,
      ownership_type: OwnershipType.COMPANY_OWNED_PADDY,
      status: BatchStatus.COMPLETED,
    } as ProductionBatchEntity;

    manager.findOne.mockImplementation((entity) =>
      Promise.resolve(entity === ProductionOutputEntity ? output : batch),
    );
    const queryBuilder = {
      select: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getRawOne: vi.fn().mockResolvedValue({ allocated_quantity_kg: '30.00' }),
    };
    manager.createQueryBuilder.mockReturnValue(queryBuilder);

    const lot = await service.createFinishedGoodsLot(
      {
        source_production_output_id: output.id,
        quantity_kg: 70,
      },
      companyId,
      userId,
    );

    expect(lot.status).toBe(FinishedGoodsStatus.QUARANTINE);
    expect(lot.original_quantity_kg).toBe('70.00');
    expect(lot.barcode).toMatch(/^FG[A-F0-9]{32}$/);
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'lot.source_finished_goods_lot_id IS NULL',
    );
    expect(
      savedRecords.some(
        ({ entity, value }) =>
          entity === FinishedGoodsStockMovementEntity &&
          value.movement_type === FinishedGoodsMovementType.PRODUCTION_OUTPUT &&
          value.direction === FinishedGoodsMovementDirection.IN,
      ),
    ).toBe(true);

    queryBuilder.getRawOne.mockResolvedValue({
      allocated_quantity_kg: '100.00',
    });
    await expect(
      service.createFinishedGoodsLot(
        { source_production_output_id: output.id, quantity_kg: 0.01 },
        companyId,
        userId,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects packaging of quarantined stock', async () => {
    manager.findOne.mockResolvedValue({
      id: 'quarantined-lot',
      company_id: companyId,
      status: FinishedGoodsStatus.QUARANTINE,
      current_quantity_kg: '25.00',
    } as FinishedGoodsLotEntity);

    await expect(
      service.createPackagingRun(
        {
          source_finished_goods_lot_id: 'quarantined-lot',
          package_size_kg: 5,
          package_count: 2,
        },
        companyId,
        userId,
      ),
    ).rejects.toThrow('Only released finished-goods stock can be packaged');
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('preserves customer ownership and balance in packaging ledger entries', async () => {
    manager.findOne.mockResolvedValue({
      id: 'released-lot',
      company_id: companyId,
      mill_id: millId,
      source_production_output_id: 'output-1',
      source_finished_goods_lot_id: null,
      ownership_type: OwnershipType.CUSTOMER_OWNED_RICE,
      owner_reference: 'CUSTOMER-JOB-9',
      warehouse_name: 'Mill Warehouse',
      product_sku: 'RICE-01',
      brand_name: null,
      quality_grade: 'GRADE_A',
      status: FinishedGoodsStatus.RELEASED,
      current_quantity_kg: '10.00',
    } as FinishedGoodsLotEntity);

    const result = await service.createPackagingRun(
      {
        source_finished_goods_lot_id: 'released-lot',
        package_size_kg: 2.5,
        package_count: 2,
      },
      companyId,
      userId,
    );

    expect(result.finished_goods_lot.ownership_type).toBe(
      OwnershipType.CUSTOMER_OWNED_RICE,
    );
    expect(result.finished_goods_lot.owner_reference).toBe('CUSTOMER-JOB-9');
    expect(result.finished_goods_lot.current_quantity_kg).toBe('5.00');
    expect(result.finished_goods_lot.source_production_output_id).toBe('output-1');
    const movements = savedRecords.filter(
      ({ entity }) => entity === FinishedGoodsStockMovementEntity,
    );
    expect(movements).toHaveLength(2);
    expect(
      movements.every(
        ({ value }) =>
          value.ownership_type === OwnershipType.CUSTOMER_OWNED_RICE &&
          value.owner_reference === 'CUSTOMER-JOB-9',
      ),
    ).toBe(true);
    expect(
      movements.map(({ value }) => value.movement_type),
    ).toEqual([
      FinishedGoodsMovementType.PACKAGING_INPUT,
      FinishedGoodsMovementType.PACKAGING_OUTPUT,
    ]);
    expect(result.packaging_run).toHaveProperty(
      'output_finished_goods_lot_id',
      result.finished_goods_lot.id,
    );
    expect(auditService.logAction).toHaveBeenCalled();
  });
});
