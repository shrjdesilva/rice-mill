import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { InventoryProductionService } from './inventory-production.service.js';
import {
  OwnershipType,
  PaddyLotStatus,
  MovementType,
  BatchType,
  BatchStatus,
  OutputType,
  VarianceStatus,
  PaddyLotEntity,
  StockMovementEntity,
  ProductionBatchEntity,
  ProductionOutputEntity,
  ProductionVarianceEntity,
} from './entities/inventory-production.entity.js';

describe('InventoryProductionService', () => {
  let service: InventoryProductionService;
  let mockManager: any;
  let mockDataSource: any;
  let mockLotRepo: any;
  let mockMovementRepo: any;
  let mockBatchRepo: any;
  let mockOutputRepo: any;
  let mockVarianceRepo: any;
  let mockAuditService: any;

  const companyId = '11111111-1111-1111-1111-111111111111';
  const millId = '22222222-2222-2222-2222-222222222222';
  const userId = '33333333-3333-3333-3333-333333333333';
  const managerUserId = '44444444-4444-4444-4444-444444444444';

  beforeEach(() => {
    mockManager = {
      create: vi.fn((_entity, data) => ({ id: 'generated-id', ...data })),
      save: vi.fn((_entity, data) => Promise.resolve({ id: 'generated-id', ...data })),
      findOne: vi.fn(),
      find: vi.fn(),
    };

    mockDataSource = {
      transaction: vi.fn((cb) => cb(mockManager)),
    };

    mockLotRepo = { findOne: vi.fn(), find: vi.fn(), save: vi.fn(), createQueryBuilder: vi.fn() };
    mockMovementRepo = { createQueryBuilder: vi.fn() };
    mockBatchRepo = { findOne: vi.fn(), count: vi.fn(), save: vi.fn(), createQueryBuilder: vi.fn() };
    mockOutputRepo = {};
    mockVarianceRepo = { save: vi.fn(), createQueryBuilder: vi.fn() };
    mockAuditService = { logAction: vi.fn().mockResolvedValue({}) };

    service = new InventoryProductionService(
      mockDataSource,
      mockLotRepo,
      mockMovementRepo,
      mockBatchRepo,
      mockOutputRepo,
      mockVarianceRepo,
      mockAuditService,
    );
  });

  it('prevents company production batch from consuming customer-owned paddy', async () => {
    mockBatchRepo.findOne.mockResolvedValue(null);
    mockManager.findOne.mockResolvedValue({
      id: 'lot-1',
      lot_number: 'CUST-001',
      company_id: companyId,
      mill_id: millId,
      ownership_type: OwnershipType.CUSTOMER_OWNED_PADDY,
      current_quantity_kg: '5000.00',
      status: PaddyLotStatus.ACTIVE,
    } as PaddyLotEntity);

    await expect(
      service.createProductionBatch(
        {
          batch_number: 'PB-001',
          mill_id: millId,
          warehouse_name: 'Main WH',
          batch_type: BatchType.COMPANY_PRODUCTION,
          paddy_lot_id: 'lot-1',
          input_quantity_kg: 1000,
        },
        companyId,
        userId,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents customer milling batch from consuming company-owned paddy', async () => {
    mockBatchRepo.findOne.mockResolvedValue(null);
    mockManager.findOne.mockResolvedValue({
      id: 'lot-2',
      lot_number: 'COMP-001',
      company_id: companyId,
      mill_id: millId,
      ownership_type: OwnershipType.COMPANY_OWNED_PADDY,
      current_quantity_kg: '5000.00',
      status: PaddyLotStatus.ACTIVE,
    } as PaddyLotEntity);

    await expect(
      service.createProductionBatch(
        {
          batch_number: 'CM-001',
          mill_id: millId,
          warehouse_name: 'Main WH',
          batch_type: BatchType.CUSTOMER_MILLING,
          paddy_lot_id: 'lot-2',
          input_quantity_kg: 1000,
          customer_job_ref: 'JOB-100',
        },
        companyId,
        userId,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents negative stock on OUT movement', async () => {
    mockManager.findOne.mockResolvedValue({
      id: 'lot-1',
      lot_number: 'COMP-001',
      company_id: companyId,
      mill_id: millId,
      ownership_type: OwnershipType.COMPANY_OWNED_PADDY,
      current_quantity_kg: '200.00',
      status: PaddyLotStatus.ACTIVE,
    } as PaddyLotEntity);

    await expect(
      service.recordStockMovement(
        {
          paddy_lot_id: 'lot-1',
          movement_type: MovementType.ISSUE,
          quantity_kg: 250,
          from_location: 'Main WH',
          to_location: 'Branch WH',
        },
        companyId,
        userId,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('reconciles production outputs, explained loss, and flags unexplained variance', async () => {
    const batch: Partial<ProductionBatchEntity> = {
      id: 'batch-1',
      batch_number: 'PB-100',
      company_id: companyId,
      ownership_type: OwnershipType.COMPANY_OWNED_PADDY,
      input_quantity_kg: '1000.00',
      recovery_benchmark_percent: '60.00',
      status: BatchStatus.IN_PROGRESS,
    };

    const recordedOutputs: Partial<ProductionOutputEntity>[] = [
      { output_type: OutputType.WHOLE_RICE, quantity_kg: '550.00' },
      { output_type: OutputType.BROKEN_RICE, quantity_kg: '50.00' },
      { output_type: OutputType.BRAN, quantity_kg: '80.00' },
      { output_type: OutputType.HUSK, quantity_kg: '200.00' },
    ];

    mockManager.findOne
      .mockResolvedValueOnce(batch) // ProductionBatchEntity
      .mockResolvedValueOnce(null); // ProductionVarianceEntity
    mockManager.find.mockResolvedValue(recordedOutputs);

    const res = await service.recordProductionOutputs(
      'batch-1',
      {
        outputs: [
          { output_type: OutputType.WHOLE_RICE, quantity_kg: 550, target_warehouse: 'FG-WH' },
          { output_type: OutputType.BROKEN_RICE, quantity_kg: 50, target_warehouse: 'FG-WH' },
          { output_type: OutputType.BRAN, quantity_kg: 80, target_warehouse: 'BP-WH' },
          { output_type: OutputType.HUSK, quantity_kg: 200, target_warehouse: 'BP-WH' },
        ],
        explained_loss_kg: 100,
      },
      companyId,
      userId,
    );

    // 1000 input - 880 outputs - 100 explained loss = 20 unexplained variance
    expect(res.variance.total_actual_output_kg).toBe('880.00');
    expect(res.variance.explained_loss_kg).toBe('100.00');
    expect(res.variance.unexplained_variance_kg).toBe('20.00');
    expect(res.variance.status).toBe(VarianceStatus.PENDING_REVIEW);
  });

  it('enforces segregation of duties when reviewing variance', async () => {
    mockBatchRepo.findOne.mockResolvedValue({
      id: 'batch-1',
      company_id: companyId,
      variance: {
        id: 'var-1',
        submitted_by: userId,
        status: VarianceStatus.PENDING_REVIEW,
      } as ProductionVarianceEntity,
    });

    await expect(
      service.reviewVariance(
        'batch-1',
        { decision: 'APPROVED', investigation_notes: 'Self-approval attempt' },
        companyId,
        userId,
      ),
    ).rejects.toThrow(ForbiddenException);

    // Different manager user succeeds
    mockVarianceRepo.save.mockImplementation((v: any) => Promise.resolve(v));
    const approved = await service.reviewVariance(
      'batch-1',
      { decision: 'APPROVED', investigation_notes: 'Verified moisture shrinkage' },
      companyId,
      managerUserId,
    );
    expect(approved.status).toBe(VarianceStatus.APPROVED);
    expect(approved.approved_by).toBe(managerUserId);
  });
});
