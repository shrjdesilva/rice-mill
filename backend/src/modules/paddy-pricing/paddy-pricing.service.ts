import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  PaddyPriceRuleEntity,
  PaddyVarietyEntity,
} from './entities/paddy-pricing.entity.js';
import {
  CalculatePaddyPriceDto,
  CreatePaddyPriceRuleDto,
  CreatePaddyVarietyDto,
  ListPaddyPriceRulesDto,
  UpdatePaddyVarietyDto,
} from './dto/paddy-pricing.dto.js';
import { AuditService } from '../audit/audit.service.js';

const DEFAULT_SRI_LANKAN_VARIETIES = [
  {
    variety_code: 'KEERI-SAMBA',
    name: 'Keeri Samba',
    category: 'KEERI_SAMBA',
    default_recovery_benchmark_percent: 60,
    standard_moisture_percent: 14,
    max_moisture_percent: 22,
    description: 'Premium short-grain Sri Lankan samba paddy',
  },
  {
    variety_code: 'SAMBA',
    name: 'Samba',
    category: 'SAMBA',
    default_recovery_benchmark_percent: 60,
    standard_moisture_percent: 14,
    max_moisture_percent: 22,
    description: 'Standard Sri Lankan samba paddy',
  },
  {
    variety_code: 'NADU-W',
    name: 'White Nadu',
    category: 'NADU',
    default_recovery_benchmark_percent: 62,
    standard_moisture_percent: 14,
    max_moisture_percent: 22,
    description: 'White Nadu parboiled/raw paddy',
  },
  {
    variety_code: 'NADU-R',
    name: 'Red Nadu',
    category: 'RED_RAW',
    default_recovery_benchmark_percent: 61,
    standard_moisture_percent: 14,
    max_moisture_percent: 22,
    description: 'Red Nadu paddy variety',
  },
  {
    variety_code: 'BG-300',
    name: 'BG 300 (White Raw)',
    category: 'WHITE_RAW',
    default_recovery_benchmark_percent: 60,
    standard_moisture_percent: 14,
    max_moisture_percent: 22,
    description: 'High-yielding BG 300 white raw paddy',
  },
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class PaddyPricingService {
  constructor(
    @InjectRepository(PaddyVarietyEntity)
    private readonly varietyRepository: Repository<PaddyVarietyEntity>,
    @InjectRepository(PaddyPriceRuleEntity)
    private readonly priceRuleRepository: Repository<PaddyPriceRuleEntity>,
    private readonly auditService: AuditService,
  ) {}

  async listVarieties(companyId: string): Promise<PaddyVarietyEntity[]> {
    return this.varietyRepository.find({
      where: { company_id: companyId },
      order: { variety_code: 'ASC' },
    });
  }

  async createVariety(
    companyId: string,
    actorUserId: string,
    dto: CreatePaddyVarietyDto,
  ): Promise<PaddyVarietyEntity> {
    const code = dto.variety_code.trim().toUpperCase();
    const existing = await this.varietyRepository.findOne({
      where: { company_id: companyId, variety_code: code },
    });
    if (existing) {
      throw new ConflictException(`Paddy variety code "${code}" already exists`);
    }

    const variety = this.varietyRepository.create({
      company_id: companyId,
      variety_code: code,
      name: dto.name.trim(),
      category: dto.category || 'NADU',
      default_recovery_benchmark_percent: (
        dto.default_recovery_benchmark_percent ?? 60
      ).toFixed(2),
      standard_moisture_percent: (dto.standard_moisture_percent ?? 14).toFixed(2),
      max_moisture_percent: (dto.max_moisture_percent ?? 22).toFixed(2),
      description: dto.description?.trim() || null,
      status: 'active',
    });

    const saved = await this.varietyRepository.save(variety);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'PADDY_VARIETY_CREATED',
      entity_type: 'paddy_variety',
      entity_id: saved.id,
      new_values: { variety_code: saved.variety_code, name: saved.name },
    });

    return saved;
  }

  async updateVariety(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: UpdatePaddyVarietyDto,
  ): Promise<PaddyVarietyEntity> {
    const variety = await this.varietyRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!variety) {
      throw new NotFoundException('Paddy variety not found');
    }

    Object.assign(variety, {
      name: dto.name?.trim() ?? variety.name,
      category: dto.category ?? variety.category,
      default_recovery_benchmark_percent:
        dto.default_recovery_benchmark_percent !== undefined
          ? dto.default_recovery_benchmark_percent.toFixed(2)
          : variety.default_recovery_benchmark_percent,
      standard_moisture_percent:
        dto.standard_moisture_percent !== undefined
          ? dto.standard_moisture_percent.toFixed(2)
          : variety.standard_moisture_percent,
      max_moisture_percent:
        dto.max_moisture_percent !== undefined
          ? dto.max_moisture_percent.toFixed(2)
          : variety.max_moisture_percent,
      description:
        dto.description !== undefined ? dto.description.trim() || null : variety.description,
      status: dto.status ?? variety.status,
    });

    const saved = await this.varietyRepository.save(variety);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'PADDY_VARIETY_UPDATED',
      entity_type: 'paddy_variety',
      entity_id: saved.id,
      new_values: { name: saved.name, status: saved.status },
    });

    return saved;
  }

  async seedDefaultVarieties(
    companyId: string,
    actorUserId: string,
  ): Promise<{ created: number; total: number }> {
    let created = 0;
    for (const def of DEFAULT_SRI_LANKAN_VARIETIES) {
      const existing = await this.varietyRepository.findOne({
        where: { company_id: companyId, variety_code: def.variety_code },
      });
      if (!existing) {
        await this.createVariety(companyId, actorUserId, def);
        created += 1;
      }
    }
    return { created, total: DEFAULT_SRI_LANKAN_VARIETIES.length };
  }

  async listPriceRules(
    companyId: string,
    filters: ListPaddyPriceRulesDto = {},
  ): Promise<PaddyPriceRuleEntity[]> {
    const qb = this.priceRuleRepository
      .createQueryBuilder('rule')
      .leftJoinAndSelect('rule.variety', 'variety')
      .where('rule.company_id = :companyId', { companyId })
      .orderBy('rule.effective_from', 'DESC')
      .addOrderBy('rule.created_at', 'DESC');

    if (filters.variety_id) {
      qb.andWhere('rule.variety_id = :varietyId', { varietyId: filters.variety_id });
    }
    if (filters.approval_status?.trim()) {
      qb.andWhere('rule.approval_status = :status', {
        status: filters.approval_status.trim(),
      });
    }
    if (filters.season?.trim()) {
      qb.andWhere('rule.season = :season', { season: filters.season.trim() });
    }

    return qb.getMany();
  }

  async createPriceRule(
    companyId: string,
    actorUserId: string,
    dto: CreatePaddyPriceRuleDto,
  ): Promise<PaddyPriceRuleEntity> {
    const variety = await this.varietyRepository.findOne({
      where: { id: dto.variety_id, company_id: companyId },
    });
    if (!variety) {
      throw new NotFoundException('Paddy variety not found in this company');
    }

    if (dto.effective_to && dto.effective_to < dto.effective_from) {
      throw new BadRequestException('effective_to cannot be earlier than effective_from');
    }

    const rule = this.priceRuleRepository.create({
      company_id: companyId,
      variety_id: variety.id,
      quality_grade: dto.quality_grade || 'STANDARD',
      season: dto.season || 'ALL',
      location_district: dto.location_district?.trim() || null,
      base_price_per_kg_lkr: dto.base_price_per_kg_lkr.toFixed(2),
      standard_moisture_percent: (
        dto.standard_moisture_percent ?? Number(variety.standard_moisture_percent)
      ).toFixed(2),
      max_moisture_percent: (
        dto.max_moisture_percent ?? Number(variety.max_moisture_percent)
      ).toFixed(2),
      moisture_deduction_percent_per_point: (
        dto.moisture_deduction_percent_per_point ?? 1.5
      ).toFixed(2),
      foreign_matter_deduction_percent: (
        dto.foreign_matter_deduction_percent ?? 1.0
      ).toFixed(2),
      effective_from: dto.effective_from,
      effective_to: dto.effective_to || null,
      approval_status: 'PENDING_APPROVAL',
      submitted_by: actorUserId,
      notes: dto.notes?.trim() || null,
    });

    const saved = await this.priceRuleRepository.save(rule);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'PADDY_PRICE_RULE_SUBMITTED',
      entity_type: 'paddy_price_rule',
      entity_id: saved.id,
      new_values: {
        variety_id: saved.variety_id,
        quality_grade: saved.quality_grade,
        season: saved.season,
        base_price_per_kg_lkr: saved.base_price_per_kg_lkr,
        effective_from: saved.effective_from,
      },
    });

    return saved;
  }

  async approvePriceRule(
    id: string,
    companyId: string,
    actorUserId: string,
    approvalNotes: string,
  ): Promise<PaddyPriceRuleEntity> {
    const rule = await this.priceRuleRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!rule) {
      throw new NotFoundException('Paddy price rule not found');
    }
    if (rule.approval_status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Only pending price rules can be approved');
    }
    if (rule.submitted_by === actorUserId) {
      throw new ForbiddenException(
        'Segregation of duties: price rule submitter cannot self-approve',
      );
    }

    // Preserve historical immutability: mark prior overlapping APPROVED rules SUPERSEDED
    const existingApproved = await this.priceRuleRepository.find({
      where: {
        company_id: companyId,
        variety_id: rule.variety_id,
        quality_grade: rule.quality_grade,
        season: rule.season,
        approval_status: 'APPROVED',
      },
    });

    for (const prior of existingApproved) {
      if (
        prior.id !== rule.id &&
        (prior.location_district ?? null) === (rule.location_district ?? null) &&
        prior.effective_from <= rule.effective_from
      ) {
        prior.approval_status = 'SUPERSEDED';
        if (!prior.effective_to) {
          prior.effective_to = rule.effective_from;
        }
        await this.priceRuleRepository.save(prior);
      }
    }

    rule.approval_status = 'APPROVED';
    rule.approved_by = actorUserId;
    rule.approved_at = new Date();
    rule.approval_notes = approvalNotes.trim();

    const saved = await this.priceRuleRepository.save(rule);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'PADDY_PRICE_RULE_APPROVED',
      entity_type: 'paddy_price_rule',
      entity_id: saved.id,
      reason: approvalNotes.trim(),
      new_values: {
        approval_status: 'APPROVED',
        base_price_per_kg_lkr: saved.base_price_per_kg_lkr,
        effective_from: saved.effective_from,
      },
    });

    return saved;
  }

  async rejectPriceRule(
    id: string,
    companyId: string,
    actorUserId: string,
    approvalNotes: string,
  ): Promise<PaddyPriceRuleEntity> {
    const rule = await this.priceRuleRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!rule) {
      throw new NotFoundException('Paddy price rule not found');
    }
    if (rule.approval_status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Only pending price rules can be rejected');
    }
    if (rule.submitted_by === actorUserId) {
      throw new ForbiddenException(
        'Segregation of duties: price rule submitter cannot self-review',
      );
    }

    rule.approval_status = 'REJECTED';
    rule.approved_by = actorUserId;
    rule.approved_at = new Date();
    rule.approval_notes = approvalNotes.trim();

    const saved = await this.priceRuleRepository.save(rule);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'PADDY_PRICE_RULE_REJECTED',
      entity_type: 'paddy_price_rule',
      entity_id: saved.id,
      reason: approvalNotes.trim(),
      new_values: { approval_status: 'REJECTED' },
    });

    return saved;
  }

  async calculatePrice(companyId: string, dto: CalculatePaddyPriceDto) {
    const effectiveDate = dto.effective_date || new Date().toISOString().slice(0, 10);
    const qualityGrade = dto.quality_grade || 'STANDARD';
    const season = dto.season || 'ALL';
    const district = dto.location_district?.trim() || null;

    // Fetch approved OR historical superseded rules active on effectiveDate (protects historical lookups)
    const candidates = await this.priceRuleRepository
      .createQueryBuilder('rule')
      .leftJoinAndSelect('rule.variety', 'variety')
      .where('rule.company_id = :companyId', { companyId })
      .andWhere('rule.variety_id = :varietyId', { varietyId: dto.variety_id })
      .andWhere('rule.quality_grade = :qualityGrade', { qualityGrade })
      .andWhere('rule.approval_status IN (:...statuses)', {
        statuses: ['APPROVED', 'SUPERSEDED'],
      })
      .andWhere('rule.effective_from <= :effectiveDate', { effectiveDate })
      .andWhere('(rule.effective_to IS NULL OR rule.effective_to >= :effectiveDate)', {
        effectiveDate,
      })
      .orderBy('rule.effective_from', 'DESC')
      .getMany();

    // Rank best match: exact district + exact season > exact district + ALL > global + exact season > global + ALL
    const matched =
      candidates.find(
        (r) =>
          district &&
          r.location_district?.toLowerCase() === district.toLowerCase() &&
          r.season === season,
      ) ||
      candidates.find(
        (r) =>
          district &&
          r.location_district?.toLowerCase() === district.toLowerCase() &&
          r.season === 'ALL',
      ) ||
      candidates.find((r) => !r.location_district && r.season === season) ||
      candidates.find((r) => !r.location_district && r.season === 'ALL');

    if (!matched) {
      throw new NotFoundException(
        `No approved price rule found for variety on ${effectiveDate} (${qualityGrade}, ${season})`,
      );
    }

    const baseRate = Number(matched.base_price_per_kg_lkr);
    const standardMoisture = Number(matched.standard_moisture_percent);
    const maxMoisture = Number(matched.max_moisture_percent);
    const moistureDeductionPerPoint = Number(matched.moisture_deduction_percent_per_point);
    const foreignMatterRate = Number(matched.foreign_matter_deduction_percent);

    const exceedsMaxMoisture = dto.moisture_percent > maxMoisture;
    const excessMoisturePoints = Math.max(0, round2(dto.moisture_percent - standardMoisture));
    const moistureDeductionPercent = round2(excessMoisturePoints * moistureDeductionPerPoint);
    const foreignMatterPercent = dto.foreign_matter_percent ?? 0;
    const foreignMatterDeductionPercent = round2(foreignMatterPercent * foreignMatterRate);
    const totalDeductionPercent = Math.min(
      100,
      round2(moistureDeductionPercent + foreignMatterDeductionPercent),
    );

    const deductionWeightKg = round2((dto.net_weight_kg * totalDeductionPercent) / 100);
    const payableWeightKg = round2(dto.net_weight_kg - deductionWeightKg);
    const appliedRateLkr =
      dto.negotiated_rate_per_kg_lkr != null ? round2(dto.negotiated_rate_per_kg_lkr) : baseRate;
    const grossValueLkr = round2(dto.net_weight_kg * appliedRateLkr);
    const netPayableLkr = round2(payableWeightKg * appliedRateLkr);

    return {
      price_rule_id: matched.id,
      variety_id: matched.variety_id,
      variety_name: matched.variety?.name ?? null,
      effective_date: effectiveDate,
      quality_grade: matched.quality_grade,
      season: matched.season,
      location_district: matched.location_district,
      exceeds_max_moisture: exceedsMaxMoisture,
      max_moisture_percent: maxMoisture,
      standard_moisture_percent: standardMoisture,
      input_moisture_percent: dto.moisture_percent,
      excess_moisture_points: excessMoisturePoints,
      moisture_deduction_percent: moistureDeductionPercent,
      foreign_matter_deduction_percent: foreignMatterDeductionPercent,
      total_deduction_percent: totalDeductionPercent,
      net_weight_kg: round2(dto.net_weight_kg),
      deduction_weight_kg: deductionWeightKg,
      payable_weight_kg: payableWeightKg,
      base_price_per_kg_lkr: baseRate,
      applied_rate_per_kg_lkr: appliedRateLkr,
      gross_value_lkr: grossValueLkr,
      net_payable_lkr: netPayableLkr,
    };
  }
}
