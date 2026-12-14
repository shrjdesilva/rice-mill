import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DryingCostingByProductsService } from './drying-costing-byproducts.service.js';
import {
  BatchType,
  MovementType,
  OutputType,
  PaddyLotEntity,
  StockMovementEntity,
} from '../inventory-production/entities/inventory-production.entity.js';
import { DryingBatchEntity } from './entities/drying-costing-byproducts.entity.js';

function createService(options?: {
  dryingBatch?: any;
  paddyLot?: any;
  productionBatch?: any;
  outputs?: any[];
  byProductLot?: any;
}) {
  const dryingRepo = {
    findOne: vi.fn().mockResolvedValue(options?.dryingBatch ?? null),
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn((v) => ({ id: 'dry-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const costRepo = {
    findOne: vi.fn().mockResolvedValue(null),
    create: vi.fn((v) => ({ id: 'cost-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const byProductRepo = {
    findOne: vi.fn().mockResolvedValue(options?.byProductLot ?? null),
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn((v) => ({ id: 'byp-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const paddyLotRepo = {
    findOne: vi.fn().mockResolvedValue(options?.paddyLot ?? null),
    save: vi.fn(async (v) => v),
  };
  const batchRepo = {
    findOne: vi.fn().mockResolvedValue(options?.productionBatch ?? null),
  };
  const outputRepo = {
    find: vi.fn().mockResolvedValue(options?.outputs ?? []),
  };
  const movementRepo = {
    create: vi.fn((v) => ({ id: 'mov-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const auditService = {
    logAction: vi.fn().mockResolvedValue(undefined),
  };

  const dataSource = {
    transaction: vi.fn(async (cb: any) =>
      cb({
        getRepository: (entity: any) => {
          if (entity === DryingBatchEntity) return dryingRepo;
          if (entity === PaddyLotEntity) return paddyLotRepo;
          if (entity === StockMovementEntity) return movementRepo;
          return dryingRepo;
        },
      }),
    ),
  };

  return {
    service: new DryingCostingByProductsService(
      dryingRepo as never,
      costRepo as never,
      byProductRepo as never,
      paddyLotRepo as never,
      batchRepo as never,
      outputRepo as never,
      auditService as never,
      dataSource as never,
    ),
    movementRepo,
    paddyLotRepo,
  };
}

describe('DryingCostingByProductsService (M19, M20, M23)', () => {
  it('records drying moisture loss and posts PROCESS_LOSS stock movement on completion', async () => {
    const lot: any = {
      id: 'lot-1',
      company_id: 'comp-1',
      mill_id: 'mill-1',
      ownership_type: 'COMPANY_OWNED_PADDY',
      owner_reference: 'FRM-00001',
      current_quantity_kg: '2000.00',
      moisture_percent: '19.00',
    };
    const drying: any = {
      id: 'dry-1',
      company_id: 'comp-1',
      mill_id: 'mill-1',
      drying_number: 'DRY-00001',
      paddy_lot_id: 'lot-1',
      dryer_name: 'Dryer #1',
      input_quantity_kg: '2000.00',
      initial_moisture_percent: '19.00',
      fuel_cost_lkr: '5000.00',
      electricity_cost_lkr: '2000.00',
      labour_cost_lkr: '1500.00',
      status: 'IN_PROGRESS',
    };

    const { service, movementRepo } = createService({ dryingBatch: drying, paddyLot: lot });

    const completed = await service.completeDryingBatch('dry-1', 'comp-1', 'user-1', {
      output_quantity_kg: 1920,
      final_moisture_percent: 14,
    });

    expect(completed.status).toBe('COMPLETED');
    expect(completed.moisture_loss_kg).toBe('80.00');
    expect(lot.current_quantity_kg).toBe('1920.00');
    expect(lot.moisture_percent).toBe('14.00');
    expect(movementRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        movement_type: MovementType.PROCESS_LOSS,
        quantity_kg: '80.00',
      }),
    );
  });

  it('computes net rice cost per kg accurately from batch costs and rice outputs', async () => {
    const { service } = createService({
      productionBatch: { id: 'batch-1', company_id: 'comp-1', mill_id: 'mill-1' },
      outputs: [
        { output_type: OutputType.WHOLE_RICE, quantity_kg: '550.00' },
        { output_type: OutputType.BROKEN_RICE, quantity_kg: '50.00' },
        { output_type: OutputType.BRAN, quantity_kg: '80.00' },
      ],
    });

    // Total cost = 120,000 + 5,000 + 3,000 + 2,000 = 130,000; By-product credit = 10,000 -> Net = 120,000 / 600 kg = 200.0000 LKR/kg
    const cost = await service.upsertBatchCost('comp-1', 'user-1', {
      production_batch_id: 'batch-1',
      paddy_cost_lkr: 120000,
      drying_cost_lkr: 5000,
      labour_cost_lkr: 3000,
      electricity_fuel_cost_lkr: 2000,
      byproduct_credit_lkr: 10000,
    });

    expect(cost.total_production_cost_lkr).toBe('130000.00');
    expect(cost.net_rice_cost_lkr).toBe('120000.00');
    expect(cost.output_rice_kg).toBe('600.00');
    expect(cost.cost_per_kg_lkr).toBe('200.0000');
  });

  it('enforces by-product ownership segregation on customer milling batches and dispatch', async () => {
    const { service } = createService({
      productionBatch: {
        id: 'batch-cust',
        company_id: 'comp-1',
        mill_id: 'mill-1',
        batch_type: BatchType.CUSTOMER_MILLING,
      },
      byProductLot: {
        id: 'byp-1',
        company_id: 'comp-1',
        ownership_type: 'CUSTOMER_OWNED_BYPRODUCT',
        current_quantity_kg: '100.00',
      },
    });

    // Cannot classify customer milling by-products as company-owned without OFFSET_MILLING_FEE contract
    await expect(
      service.createByProductLot('comp-1', 'user-1', {
        mill_id: 'mill-1',
        production_batch_id: 'batch-cust',
        byproduct_type: 'BRAN',
        ownership_type: 'COMPANY_OWNED_BYPRODUCT',
        quantity_kg: 100,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    // Cannot sell customer-owned by-products as company stock
    await expect(
      service.dispatchByProduct('byp-1', 'comp-1', 'user-1', {
        quantity_kg: 50,
        disposition: 'SOLD',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
