import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { FarmerEnterpriseService } from './farmer-enterprise.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => ({ id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
  };
}

function buildService() {
  const dataSource = {
    query: vi.fn(async (sql: string) => {
      if (sql.includes('paddy_purchases')) {
        return [{ total_purchases: 3, total_purchased_kg: 4500, total_purchase_value_lkr: 540000 }];
      }
      return [{ total_payments: 2, total_paid_lkr: 340000 }];
    }),
  };
  const farmerRepo = makeRepo();
  const farmRepo = makeRepo();
  const seasonRepo = makeRepo();
  const cultRepo = makeRepo();
  const docRepo = makeRepo();
  const agrRepo = makeRepo();
  const verLogRepo = makeRepo();
  const auditSecurity = { recordSecurityEvent: vi.fn(async () => ({})) };

  const service = new FarmerEnterpriseService(
    dataSource as any,
    farmerRepo as any,
    farmRepo as any,
    seasonRepo as any,
    cultRepo as any,
    docRepo as any,
    agrRepo as any,
    verLogRepo as any,
    auditSecurity as any,
  );
  return { service, farmerRepo, farmRepo, seasonRepo, cultRepo, docRepo, agrRepo };
}

describe('FarmerEnterpriseService (M11 Farmer & Farm Management)', () => {
  it('prevents duplicate cultivation records for the same farm, season, and variety', async () => {
    const { service, farmRepo, cultRepo } = buildService();
    farmRepo.findOne.mockResolvedValue({ id: 'farm-1', farmer_id: 'f-1', company_id: 'comp-1' });
    cultRepo.findOne.mockResolvedValue({ id: 'existing-cult' });

    await expect(
      service.createCultivationRecord('comp-1', 'user-1', {
        farmer_id: 'f-1',
        farm_id: 'farm-1',
        season_id: 'season-maha',
        paddy_variety: 'Nadu',
        cultivated_extent: 4.5,
        expected_quantity_kg: 9000,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks self-approval of farmer registration and requires reason on rejection', async () => {
    const { service, farmerRepo } = buildService();
    farmerRepo.findOne.mockResolvedValue({
      id: 'f-1',
      company_id: 'comp-1',
      farmer_code: 'FRM-0001',
      created_by: 'officer-1',
      verification_status: 'SUBMITTED',
    });

    // Creator cannot approve their own registration
    await expect(
      service.decideVerification('comp-1', 'f-1', 'officer-1', { action: 'APPROVE' }),
    ).rejects.toThrow(ForbiddenException);

    // Rejection requires a reason
    await expect(
      service.decideVerification('comp-1', 'f-1', 'mgr-1', { action: 'REJECT' }),
    ).rejects.toThrow(BadRequestException);

    // Independent manager approval succeeds
    const res = await service.decideVerification('comp-1', 'f-1', 'mgr-1', {
      action: 'APPROVE',
      reason: 'NIC and farm deed verified',
    });
    expect(res.farmer.verification_status).toBe('ACTIVE');
  });

  it('seeds Yala and Maha seasons and computes read-only M13/M16 farmer ledger summary', async () => {
    const { service } = buildService();
    const seeded = await service.seedDefaultSeasons('comp-1', 'user-1');
    expect(seeded.created).toBe(2);

    const ledger = await service.getFarmerReadOnlySummary('comp-1', 'f-1');
    expect(ledger.total_purchased_kg).toBe(4500);
    expect(ledger.total_purchase_value_lkr).toBe(540000);
    expect(ledger.total_paid_lkr).toBe(340000);
    expect(ledger.outstanding_payable_lkr).toBe(200000);
  });
});
