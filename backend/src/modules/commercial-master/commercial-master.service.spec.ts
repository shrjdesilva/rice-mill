import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CommercialMasterService } from './commercial-master.service.js';

function createService(options?: {
  dupShop?: any;
  shop?: any;
  existingVisit?: any;
}) {
  const productRepo = {
    findOne: vi.fn().mockResolvedValue(null),
    create: vi.fn((v) => ({ id: 'prod-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const qb = {
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    getOne: vi.fn().mockResolvedValue(options?.dupShop ?? null),
  };
  const shopRepo = {
    createQueryBuilder: vi.fn().mockReturnValue(qb),
    count: vi.fn().mockResolvedValue(0),
    findOne: vi.fn().mockResolvedValue(options?.shop ?? null),
    create: vi.fn((v) => ({ id: 'shop-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const visitRepo = {
    findOne: vi.fn().mockResolvedValue(options?.existingVisit ?? null),
    create: vi.fn((v) => ({ id: 'visit-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const auditService = {
    logAction: vi.fn().mockResolvedValue(undefined),
  };

  return {
    service: new CommercialMasterService(
      productRepo as never,
      shopRepo as never,
      visitRepo as never,
      auditService as never,
    ),
    shopRepo,
    visitRepo,
  };
}

describe('CommercialMasterService (M28-M30)', () => {
  it('assigns permanent SHP-00001 ID and rejects duplicate shop phone/BRN', async () => {
    const { service } = createService({ dupShop: null });
    const shop = await service.createShop('comp-1', 'user-1', {
      shop_name: 'Lanka Super Mart',
      owner_name: 'S. Perera',
      phone: '011 234 5678',
      credit_limit_lkr: 250000,
      credit_days: 30,
    });
    expect(shop.shop_code).toBe('SHP-00001');
    expect(shop.approval_status).toBe('PENDING_APPROVAL');

    const { service: dupService } = createService({
      dupShop: { id: 'shop-1', shop_code: 'SHP-00001', shop_name: 'Lanka Super Mart' },
    });
    await expect(
      dupService.createShop('comp-1', 'user-1', {
        shop_name: 'Lanka Super Mart Duplicate',
        owner_name: 'S. Perera',
        phone: '0112345678',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('blocks self-approval of shop registration (segregation of duties)', async () => {
    const { service } = createService({
      shop: {
        id: 'shop-1',
        company_id: 'comp-1',
        approval_status: 'PENDING_APPROVAL',
        submitted_by: 'user-1',
      },
    });

    await expect(
      service.approveShop('shop-1', 'comp-1', 'user-1', 'self approve'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('deduplicates offline-synced shop visits via client_sync_id and blocks unapproved shops', async () => {
    const { service: dedupService, visitRepo } = createService({
      existingVisit: { id: 'visit-existing', client_sync_id: 'sync-abc-1' },
    });

    const res = await dedupService.recordShopVisit('comp-1', 'rep-1', {
      shop_id: 'shop-1',
      client_sync_id: 'sync-abc-1',
      visit_date: '2026-12-14',
    });
    expect(res.deduplicated).toBe(true);
    expect(res.visit.id).toBe('visit-existing');
    expect(visitRepo.save).not.toHaveBeenCalled();

    const { service: unapprovedService } = createService({
      existingVisit: null,
      shop: { id: 'shop-2', company_id: 'comp-1', approval_status: 'PENDING_APPROVAL' },
    });
    await expect(
      unapprovedService.recordShopVisit('comp-1', 'rep-1', {
        shop_id: 'shop-2',
        visit_date: '2026-12-14',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
