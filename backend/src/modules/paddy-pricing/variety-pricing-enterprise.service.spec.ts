import { describe, expect, it, vi } from 'vitest';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { VarietyPricingEnterpriseService } from './variety-pricing-enterprise.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => ({ id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
  };
}

function buildService() {
  const dataSource = { query: vi.fn(async () => [{ id: 'f-1', status: 'active' }]) };
  const varietyRepo = makeRepo();
  const baseRuleRepo = makeRepo();
  const gradeRepo = makeRepo();
  const moistureRepo = makeRepo();
  const locationRepo = makeRepo();
  const farmerAgrRepo = makeRepo();
  const historyRepo = makeRepo();
  const auditSecurity = { recordSecurityEvent: vi.fn(async () => ({})) };

  const service = new VarietyPricingEnterpriseService(
    dataSource as any,
    varietyRepo as any,
    baseRuleRepo as any,
    gradeRepo as any,
    moistureRepo as any,
    locationRepo as any,
    farmerAgrRepo as any,
    historyRepo as any,
    auditSecurity as any,
  );
  return {
    service,
    varietyRepo,
    baseRuleRepo,
    gradeRepo,
    moistureRepo,
    locationRepo,
    farmerAgrRepo,
  };
}

describe('VarietyPricingEnterpriseService (M12 Paddy Variety & Pricing)', () => {
  it('detects overlapping moisture standards when stacking is disabled', async () => {
    const { service, moistureRepo } = buildService();
    moistureRepo.find.mockResolvedValue([
      {
        standard_code: 'MOIST-14-18',
        variety_id: null,
        min_moisture_pct: '14.00',
        max_moisture_pct: '18.00',
        allow_stacking: false,
      },
    ]);

    await expect(
      service.createMoistureStandard('comp-1', 'user-1', {
        standard_code: 'MOIST-16-20',
        min_moisture_pct: 16,
        max_moisture_pct: 20,
        adjustment_method: 'PERCENT_DEDUCTION',
        adjustment_value: 2,
        allow_stacking: false,
        effective_from: '2026-01-01',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('enforces SoD on farmer-specific agreements and prevents self-approval', async () => {
    const { service, farmerAgrRepo } = buildService();
    farmerAgrRepo.findOne.mockResolvedValue({
      id: 'agr-1',
      company_id: 'comp-1',
      agreement_code: 'FPA-1',
      requested_by: 'officer-1',
      negotiated_rate_per_kg: '125.00',
      max_quantity_kg: '5000.00',
      status: 'PENDING_APPROVAL',
    });

    await expect(
      service.approveFarmerAgreement('comp-1', 'agr-1', 'officer-1'),
    ).rejects.toThrow(ForbiddenException);

    const approved = await service.approveFarmerAgreement('comp-1', 'agr-1', 'agm-1');
    expect(approved.status).toBe('APPROVED');
  });

  it('simulates pricing across base, quality, moisture, and location rules and rejects expired rules', async () => {
    const { service, varietyRepo, baseRuleRepo, gradeRepo, moistureRepo, locationRepo } =
      buildService();

    varietyRepo.findOne.mockResolvedValue({
      id: 'var-1',
      name: 'Keeri Samba',
      status: 'active',
    });

    // Expired base price -> rejected
    baseRuleRepo.find.mockResolvedValueOnce([
      {
        id: 'rule-exp',
        base_price_per_kg_lkr: '110.00',
        effective_from: '2025-01-01',
        effective_to: '2025-12-31',
        approval_status: 'APPROVED',
      },
    ]);
    await expect(
      service.simulatePricing('comp-1', {
        variety_id: 'var-1',
        quantity_kg: 1000,
        procurement_date: '2026-05-01',
      }),
    ).rejects.toThrow(NotFoundException);

    // Active base price + Grade A (+5) + Moisture deduction (-3%) + Location (+2)
    baseRuleRepo.find.mockResolvedValueOnce([
      {
        id: 'rule-active',
        base_price_per_kg_lkr: '120.00',
        effective_from: '2026-01-01',
        effective_to: null,
        approval_status: 'APPROVED',
      },
    ]);
    gradeRepo.findOne.mockResolvedValue({
      id: 'g-1',
      grade_code: 'GRADE-A',
      adjustment_method: 'FIXED_PREMIUM',
      adjustment_value: '5.00',
    });
    moistureRepo.find.mockResolvedValue([
      {
        id: 'm-1',
        standard_code: 'MOIST-15-17',
        variety_id: 'var-1',
        min_moisture_pct: '15.00',
        max_moisture_pct: '17.00',
        adjustment_method: 'PERCENT_DEDUCTION',
        adjustment_value: '2.00',
        allow_stacking: false,
        effective_from: '2026-01-01',
        effective_to: null,
      },
    ]);
    locationRepo.find.mockResolvedValue([
      {
        id: 'l-1',
        rule_code: 'LOC-POL',
        variety_id: null,
        priority_order: 1,
        adjustment_method: 'FIXED_PREMIUM',
        adjustment_value: '3.00',
        effective_from: '2026-01-01',
        effective_to: null,
      },
    ]);

    const sim = await service.simulatePricing('comp-1', {
      variety_id: 'var-1',
      quantity_kg: 1000,
      grade_code: 'GRADE-A',
      moisture_pct: 16,
      district: 'Polonnaruwa',
      procurement_date: '2026-05-01',
    });

    // 120 + 5 = 125; 125 - 2% (2.50) = 122.50; 122.50 + 3 = 125.50
    expect(sim.suggested_final_rate_per_kg_lkr).toBe(125.5);
    expect(sim.estimated_total_lkr).toBe(125500);
    expect(sim.adjustments).toHaveLength(3);
  });
});
