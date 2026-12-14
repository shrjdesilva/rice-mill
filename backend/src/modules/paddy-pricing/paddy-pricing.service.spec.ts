import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PaddyPricingService } from './paddy-pricing.service.js';

function createPricingService(options?: {
  rule?: any;
  priorApproved?: any[];
  candidates?: any[];
}) {
  const varietyRepository = {
    findOne: vi.fn().mockResolvedValue({
      id: 'var-1',
      company_id: 'comp-1',
      variety_code: 'KEERI-SAMBA',
      name: 'Keeri Samba',
      standard_moisture_percent: '14.00',
      max_moisture_percent: '22.00',
    }),
  };

  const qb = {
    leftJoinAndSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    getMany: vi.fn().mockResolvedValue(options?.candidates ?? []),
  };

  const priceRuleRepository = {
    findOne: vi.fn().mockResolvedValue(options?.rule ?? null),
    find: vi.fn().mockResolvedValue(options?.priorApproved ?? []),
    save: vi.fn(async (v) => v),
    createQueryBuilder: vi.fn().mockReturnValue(qb),
  };

  const auditService = {
    logAction: vi.fn().mockResolvedValue(undefined),
  };

  return {
    service: new PaddyPricingService(
      varietyRepository as never,
      priceRuleRepository as never,
      auditService as never,
    ),
    priceRuleRepository,
    auditService,
  };
}

describe('PaddyPricingService (M12)', () => {
  it('blocks self-approval of a paddy price rule (segregation of duties)', async () => {
    const { service } = createPricingService({
      rule: {
        id: 'rule-1',
        company_id: 'comp-1',
        variety_id: 'var-1',
        approval_status: 'PENDING_APPROVAL',
        submitted_by: 'user-1',
      },
    });

    await expect(
      service.approvePriceRule('rule-1', 'comp-1', 'user-1', 'Self approving'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('supersedes prior approved rule without overwriting historical record when approving new rule', async () => {
    const priorRule: any = {
      id: 'rule-old',
      company_id: 'comp-1',
      variety_id: 'var-1',
      quality_grade: 'STANDARD',
      season: 'MAHA',
      location_district: null,
      base_price_per_kg_lkr: '110.00',
      effective_from: '2026-01-01',
      effective_to: null,
      approval_status: 'APPROVED',
    };
    const newRule: any = {
      id: 'rule-new',
      company_id: 'comp-1',
      variety_id: 'var-1',
      quality_grade: 'STANDARD',
      season: 'MAHA',
      location_district: null,
      base_price_per_kg_lkr: '125.00',
      effective_from: '2026-12-01',
      effective_to: null,
      approval_status: 'PENDING_APPROVAL',
      submitted_by: 'user-1',
    };

    const { service, priceRuleRepository } = createPricingService({
      rule: newRule,
      priorApproved: [priorRule],
    });

    const approved = await service.approvePriceRule(
      'rule-new',
      'comp-1',
      'user-2',
      'AGM approved Maha rate',
    );

    expect(approved.approval_status).toBe('APPROVED');
    expect(priorRule.approval_status).toBe('SUPERSEDED');
    expect(priorRule.effective_to).toBe('2026-12-01');
    expect(priorRule.base_price_per_kg_lkr).toBe('110.00');
    expect(priceRuleRepository.save).toHaveBeenCalledTimes(2);
  });

  it('calculates moisture and foreign matter deductions accurately', async () => {
    const { service } = createPricingService({
      candidates: [
        {
          id: 'rule-1',
          variety_id: 'var-1',
          variety: { name: 'Keeri Samba' },
          quality_grade: 'STANDARD',
          season: 'ALL',
          location_district: null,
          base_price_per_kg_lkr: '120.00',
          standard_moisture_percent: '14.00',
          max_moisture_percent: '22.00',
          moisture_deduction_percent_per_point: '1.50',
          foreign_matter_deduction_percent: '1.00',
          effective_from: '2026-01-01',
          effective_to: null,
          approval_status: 'APPROVED',
        },
      ],
    });

    // 1000 kg, 16% moisture (2 points above 14% -> 3% deduction), 1% foreign matter (-> 1% deduction) = 4% total deduction
    // Payable weight = 960 kg * 120 LKR = 115,200 LKR
    const quote = await service.calculatePrice('comp-1', {
      variety_id: 'var-1',
      net_weight_kg: 1000,
      moisture_percent: 16,
      foreign_matter_percent: 1,
    });

    expect(quote.exceeds_max_moisture).toBe(false);
    expect(quote.moisture_deduction_percent).toBe(3);
    expect(quote.foreign_matter_deduction_percent).toBe(1);
    expect(quote.payable_weight_kg).toBe(960);
    expect(quote.net_payable_lkr).toBe(115200);
  });
});
