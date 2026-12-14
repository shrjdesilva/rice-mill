import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { WarehouseLocationService } from './warehouse-location.service.js';

function createMockRepo() {
  return {
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
    count: vi.fn(async () => 0),
    create: vi.fn((d: any) => ({ ...d })),
    save: vi.fn(async (d: any) => ({ id: d.id || 'mock-id', ...d })),
  };
}

describe('WarehouseLocationService (M03 – Warehouse & Location Management)', () => {
  let service: WarehouseLocationService;
  let auditService: { logAction: ReturnType<typeof vi.fn> };
  let branchRepo: ReturnType<typeof createMockRepo>;
  let warehouseRepo: ReturnType<typeof createMockRepo>;
  let zoneRepo: ReturnType<typeof createMockRepo>;
  let binRepo: ReturnType<typeof createMockRepo>;
  let transferRepo: ReturnType<typeof createMockRepo>;
  let auditRepo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    auditService = { logAction: vi.fn(async () => ({})) };
    branchRepo = createMockRepo();
    warehouseRepo = createMockRepo();
    zoneRepo = createMockRepo();
    binRepo = createMockRepo();
    transferRepo = createMockRepo();
    auditRepo = createMockRepo();

    service = new WarehouseLocationService(
      auditService as any,
      branchRepo as any,
      warehouseRepo as any,
      zoneRepo as any,
      binRepo as any,
      transferRepo as any,
      auditRepo as any,
    );
  });

  it('blocks transferring CUSTOMER_OWNED stock into a COMPANY_ONLY warehouse', async () => {
    warehouseRepo.findOne
      .mockResolvedValueOnce({ id: 'wh-src', company_id: 'comp-1', ownership_policy: 'SEGREGATED' })
      .mockResolvedValueOnce({ id: 'wh-dst', company_id: 'comp-1', ownership_policy: 'COMPANY_ONLY' });

    await expect(
      service.createTransfer(
        'comp-1',
        {
          source_warehouse_id: 'wh-src',
          dest_warehouse_id: 'wh-dst',
          item_description: 'Customer Paddy Lot',
          ownership_type: 'CUSTOMER_OWNED',
          quantity_kg: 1500,
        },
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces SoD on warehouse transfer approval', async () => {
    transferRepo.findOne.mockResolvedValue({
      id: 'trf-1',
      company_id: 'comp-1',
      transfer_code: 'WTR-00001',
      status: 'PENDING_APPROVAL',
      created_by: 'user-1',
      quantity_kg: '2000.00',
      ownership_type: 'COMPANY_OWNED',
    });

    await expect(service.approveTransfer('comp-1', 'trf-1', 'user-1')).rejects.toThrow(
      ForbiddenException,
    );

    const completed = await service.approveTransfer('comp-1', 'trf-1', 'user-2');
    expect(completed.status).toBe('COMPLETED');
    expect(auditService.logAction).toHaveBeenCalledOnce();
  });

  it('flags VARIANCE_FLAGGED on physical warehouse cycle count discrepancy', async () => {
    warehouseRepo.findOne.mockResolvedValue({ id: 'wh-1', company_id: 'comp-1' });
    const audit = await service.recordAudit(
      'comp-1',
      'wh-1',
      {
        audit_date: '2026-12-15',
        book_quantity_kg: 50000,
        physical_quantity_kg: 49850,
        findings: '150 kg moisture shrinkage variance',
      },
      'auditor-1',
    );
    expect(audit.audit_code).toBe('WHA-00001');
    expect(audit.variance_kg).toBe('-150.00');
    expect(audit.status).toBe('VARIANCE_FLAGGED');
  });
});
