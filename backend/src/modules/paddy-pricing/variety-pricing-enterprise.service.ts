import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  PaddyPriceRuleEntity,
  PaddyVarietyEntity,
} from './entities/paddy-pricing.entity.js';
import {
  M12FarmerPriceAgreementEntity,
  M12LocationPriceRuleEntity,
  M12MoistureStandardEntity,
  M12PriceHistoryLogEntity,
  M12QualityGradeEntity,
} from './entities/variety-pricing-enterprise.entity.js';
import {
  CreateM12FarmerAgreementDto,
  CreateM12LocationRuleDto,
  CreateM12MoistureStandardDto,
  CreateM12QualityGradeDto,
  SimulateM12PricingDto,
} from './dto/variety-pricing-enterprise.dto.js';
import { AuditSecurityService } from '../audit/audit-security.service.js';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function applyAdjustment(base: number, method: string, value: number): number {
  switch (method) {
    case 'FIXED_PREMIUM':
      return value;
    case 'FIXED_DEDUCTION':
      return -value;
    case 'PERCENT_PREMIUM':
      return round2((base * value) / 100);
    case 'PERCENT_DEDUCTION':
      return -round2((base * value) / 100);
    default:
      return 0;
  }
}

@Injectable()
export class VarietyPricingEnterpriseService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(PaddyVarietyEntity)
    private readonly varietyRepo: Repository<PaddyVarietyEntity>,
    @InjectRepository(PaddyPriceRuleEntity)
    private readonly baseRuleRepo: Repository<PaddyPriceRuleEntity>,
    @InjectRepository(M12QualityGradeEntity)
    private readonly gradeRepo: Repository<M12QualityGradeEntity>,
    @InjectRepository(M12MoistureStandardEntity)
    private readonly moistureRepo: Repository<M12MoistureStandardEntity>,
    @InjectRepository(M12LocationPriceRuleEntity)
    private readonly locationRepo: Repository<M12LocationPriceRuleEntity>,
    @InjectRepository(M12FarmerPriceAgreementEntity)
    private readonly farmerAgrRepo: Repository<M12FarmerPriceAgreementEntity>,
    @InjectRepository(M12PriceHistoryLogEntity)
    private readonly historyRepo: Repository<M12PriceHistoryLogEntity>,
    private readonly auditSecurity: AuditSecurityService,
  ) {}

  private async logHistory(
    companyId: string,
    actorUserId: string,
    data: {
      target_type: string;
      target_id: string;
      variety_id?: string | null;
      previous_price_lkr?: number | null;
      new_price_lkr?: number | null;
      effective_from?: string | null;
      effective_to?: string | null;
      action: string;
      reason?: string | null;
    },
  ) {
    await this.historyRepo.save(
      this.historyRepo.create({
        company_id: companyId,
        target_type: data.target_type,
        target_id: data.target_id,
        variety_id: data.variety_id ?? null,
        version_no: 1,
        previous_price_lkr:
          data.previous_price_lkr !== undefined && data.previous_price_lkr !== null
            ? data.previous_price_lkr.toFixed(2)
            : null,
        new_price_lkr:
          data.new_price_lkr !== undefined && data.new_price_lkr !== null
            ? data.new_price_lkr.toFixed(2)
            : null,
        effective_from: data.effective_from ?? null,
        effective_to: data.effective_to ?? null,
        action: data.action,
        actor_user_id: actorUserId,
        reason: data.reason ?? null,
      }),
    );
  }

  async toggleVarietyStatus(companyId: string, varietyId: string, actorUserId: string) {
    const variety = await this.varietyRepo.findOne({
      where: { id: varietyId, company_id: companyId },
    });
    if (!variety) throw new NotFoundException('Paddy variety not found');
    const prev = variety.status;
    variety.status = prev === 'active' ? 'inactive' : 'active';
    const saved = await this.varietyRepo.save(variety);
    await this.logHistory(companyId, actorUserId, {
      target_type: 'paddy_varieties',
      target_id: saved.id,
      variety_id: saved.id,
      action: saved.status === 'active' ? 'VARIETY_ACTIVATED' : 'VARIETY_DEACTIVATED',
      reason: `Changed status ${prev} -> ${saved.status}`,
    });
    return saved;
  }

  async createQualityGrade(
    companyId: string,
    actorUserId: string,
    dto: CreateM12QualityGradeDto,
  ) {
    const code = dto.grade_code.trim().toUpperCase();
    const dup = await this.gradeRepo.findOne({ where: { company_id: companyId, grade_code: code } });
    if (dup) throw new ConflictException(`Quality grade code '${code}' already exists`);

    const saved = await this.gradeRepo.save(
      this.gradeRepo.create({
        company_id: companyId,
        grade_code: code,
        grade_name: dto.grade_name.trim(),
        applicable_variety_id: dto.applicable_variety_id ?? null,
        inspection_parameters_json: dto.inspection_parameters_json ?? null,
        adjustment_method: dto.adjustment_method,
        adjustment_value: dto.adjustment_value.toFixed(2),
        is_active: true,
        description: dto.description ?? null,
        created_by: actorUserId,
      }),
    );

    await this.logHistory(companyId, actorUserId, {
      target_type: 'm12_quality_grades',
      target_id: saved.id,
      variety_id: saved.applicable_variety_id,
      action: 'QUALITY_GRADE_CREATED',
      reason: `${saved.grade_code} (${saved.adjustment_method} ${saved.adjustment_value})`,
    });
    return saved;
  }

  async createMoistureStandard(
    companyId: string,
    actorUserId: string,
    dto: CreateM12MoistureStandardDto,
  ) {
    if (dto.max_moisture_pct < dto.min_moisture_pct) {
      throw new BadRequestException('max_moisture_pct cannot be less than min_moisture_pct');
    }

    const code = dto.standard_code.trim().toUpperCase();
    const dupCode = await this.moistureRepo.findOne({
      where: { company_id: companyId, standard_code: code },
    });
    if (dupCode) throw new ConflictException(`Moisture standard '${code}' already exists`);

    // Conflict detection against overlapping ranges when stacking is false
    if (!dto.allow_stacking) {
      const existing = await this.moistureRepo.find({
        where: { company_id: companyId, approval_status: 'APPROVED' },
      });
      const overlap = existing.find((s) => {
        if ((s.variety_id ?? null) !== (dto.variety_id ?? null)) return false;
        const sMin = Number(s.min_moisture_pct);
        const sMax = Number(s.max_moisture_pct);
        return dto.min_moisture_pct <= sMax && dto.max_moisture_pct >= sMin;
      });
      if (overlap) {
        throw new ConflictException(
          `Moisture band [${dto.min_moisture_pct}% - ${dto.max_moisture_pct}%] overlaps existing rule ${overlap.standard_code} (stacking disabled)`,
        );
      }
    }

    const saved = await this.moistureRepo.save(
      this.moistureRepo.create({
        company_id: companyId,
        standard_code: code,
        variety_id: dto.variety_id ?? null,
        min_moisture_pct: dto.min_moisture_pct.toFixed(2),
        max_moisture_pct: dto.max_moisture_pct.toFixed(2),
        rejection_threshold_pct:
          dto.rejection_threshold_pct !== undefined ? dto.rejection_threshold_pct.toFixed(2) : null,
        adjustment_method: dto.adjustment_method,
        adjustment_value: dto.adjustment_value.toFixed(2),
        allow_stacking: dto.allow_stacking ?? false,
        effective_from: dto.effective_from,
        effective_to: dto.effective_to ?? null,
        approval_status: 'APPROVED',
        created_by: actorUserId,
      }),
    );

    await this.logHistory(companyId, actorUserId, {
      target_type: 'm12_moisture_standards',
      target_id: saved.id,
      variety_id: saved.variety_id,
      effective_from: saved.effective_from,
      effective_to: saved.effective_to,
      action: 'MOISTURE_STANDARD_CREATED',
      reason: `${saved.standard_code}: ${saved.min_moisture_pct}% - ${saved.max_moisture_pct}%`,
    });
    return saved;
  }

  async createLocationRule(
    companyId: string,
    actorUserId: string,
    dto: CreateM12LocationRuleDto,
  ) {
    const code = dto.rule_code.trim().toUpperCase();
    const dup = await this.locationRepo.findOne({ where: { company_id: companyId, rule_code: code } });
    if (dup) throw new ConflictException(`Location rule code '${code}' already exists`);

    const saved = await this.locationRepo.save(
      this.locationRepo.create({
        company_id: companyId,
        rule_code: code,
        district: dto.district.trim(),
        divisional_area: dto.divisional_area?.trim() ?? null,
        collection_zone: dto.collection_zone?.trim() ?? null,
        mill_id: dto.mill_id ?? null,
        variety_id: dto.variety_id ?? null,
        priority_order: dto.priority_order ?? 10,
        adjustment_method: dto.adjustment_method,
        adjustment_value: dto.adjustment_value.toFixed(2),
        effective_from: dto.effective_from,
        effective_to: dto.effective_to ?? null,
        approval_status: 'PENDING_APPROVAL',
        submitted_by: actorUserId,
      }),
    );

    await this.logHistory(companyId, actorUserId, {
      target_type: 'm12_location_price_rules',
      target_id: saved.id,
      variety_id: saved.variety_id,
      effective_from: saved.effective_from,
      effective_to: saved.effective_to,
      action: 'LOCATION_RULE_SUBMITTED',
      reason: `${saved.district} priority=${saved.priority_order}`,
    });
    return saved;
  }

  async approveLocationRule(companyId: string, ruleId: string, approverUserId: string) {
    const rule = await this.locationRepo.findOne({ where: { id: ruleId, company_id: companyId } });
    if (!rule) throw new NotFoundException('Location price rule not found');
    if (rule.submitted_by === approverUserId) {
      throw new ForbiddenException('Segregation of Duties violation: cannot approve your own location rule');
    }
    rule.approval_status = 'APPROVED';
    rule.approved_by = approverUserId;
    rule.approved_at = new Date();
    const saved = await this.locationRepo.save(rule);
    await this.logHistory(companyId, approverUserId, {
      target_type: 'm12_location_price_rules',
      target_id: saved.id,
      variety_id: saved.variety_id,
      action: 'LOCATION_RULE_APPROVED',
      reason: `Approved location rule ${saved.rule_code}`,
    });
    return saved;
  }

  async createFarmerAgreement(
    companyId: string,
    actorUserId: string,
    dto: CreateM12FarmerAgreementDto,
  ) {
    if (new Date(dto.effective_to) < new Date(dto.effective_from)) {
      throw new BadRequestException('effective_to must be on or after effective_from');
    }

    // Validate farmer exists in company scope
    const [farmer] = await this.dataSource
      .query(
        `SELECT id, status FROM farmers WHERE id = ? AND company_id = ? AND deleted_at IS NULL LIMIT 1`,
        [dto.farmer_id, companyId],
      )
      .catch(() => []);
    if (!farmer) {
      throw new NotFoundException('Farmer not found or outside company scope');
    }

    const variety = await this.varietyRepo.findOne({
      where: { id: dto.variety_id, company_id: companyId },
    });
    if (!variety) throw new NotFoundException('Paddy variety not found');

    const saved = await this.farmerAgrRepo.save(
      this.farmerAgrRepo.create({
        company_id: companyId,
        agreement_code: `FPA-${Date.now().toString(36).toUpperCase()}`,
        farmer_id: dto.farmer_id,
        farm_id: dto.farm_id ?? null,
        variety_id: dto.variety_id,
        negotiated_rate_per_kg: dto.negotiated_rate_per_kg.toFixed(2),
        max_quantity_kg: dto.max_quantity_kg.toFixed(2),
        used_quantity_kg: '0.00',
        override_general_pricing: dto.override_general_pricing ?? false,
        effective_from: dto.effective_from,
        effective_to: dto.effective_to,
        reason: dto.reason,
        status: 'PENDING_APPROVAL',
        requested_by: actorUserId,
      }),
    );

    await this.logHistory(companyId, actorUserId, {
      target_type: 'm12_farmer_price_agreements',
      target_id: saved.id,
      variety_id: saved.variety_id,
      new_price_lkr: dto.negotiated_rate_per_kg,
      effective_from: saved.effective_from,
      effective_to: saved.effective_to,
      action: 'FARMER_AGREEMENT_SUBMITTED',
      reason: dto.reason,
    });
    return saved;
  }

  async approveFarmerAgreement(companyId: string, agreementId: string, approverUserId: string) {
    const agr = await this.farmerAgrRepo.findOne({
      where: { id: agreementId, company_id: companyId },
    });
    if (!agr) throw new NotFoundException('Farmer price agreement not found');
    if (agr.requested_by === approverUserId) {
      throw new ForbiddenException(
        'Segregation of Duties violation: requester cannot approve their own farmer-specific price agreement',
      );
    }
    agr.status = 'APPROVED';
    agr.approved_by = approverUserId;
    agr.approved_at = new Date();
    const saved = await this.farmerAgrRepo.save(agr);

    await this.logHistory(companyId, approverUserId, {
      target_type: 'm12_farmer_price_agreements',
      target_id: saved.id,
      variety_id: saved.variety_id,
      new_price_lkr: Number(saved.negotiated_rate_per_kg),
      action: 'FARMER_AGREEMENT_APPROVED',
      reason: `Approved farmer price agreement ${saved.agreement_code}`,
    });

    await this.auditSecurity.recordSecurityEvent(companyId, approverUserId, {
      category: 'APPROVAL',
      severity: 'MEDIUM',
      outcome: 'SUCCESS',
      module_code: 'M12',
      entity_type: 'm12_farmer_price_agreements',
      entity_id: saved.id,
      new_values_json: {
        negotiated_rate_per_kg: saved.negotiated_rate_per_kg,
        max_quantity_kg: saved.max_quantity_kg,
      },
      summary: `Approved farmer price agreement ${saved.agreement_code} @ LKR ${saved.negotiated_rate_per_kg}/kg`,
    });

    return saved;
  }

  async simulatePricing(companyId: string, dto: SimulateM12PricingDto) {
    const evalDate = dto.procurement_date || new Date().toISOString().slice(0, 10);
    const warnings: string[] = [];
    const adjustments: Array<{
      rule_type: string;
      rule_id: string;
      rule_code: string;
      method: string;
      delta_lkr_per_kg: number;
    }> = [];

    const variety = await this.varietyRepo.findOne({
      where: { id: dto.variety_id, company_id: companyId },
    });
    if (!variety) throw new NotFoundException('Paddy variety not found');
    if (variety.status !== 'active') {
      throw new BadRequestException(`Paddy variety '${variety.name}' is inactive`);
    }

    // 1. Eligible approved base price (non-expired on evalDate)
    const rules = await this.baseRuleRepo.find({
      where: { company_id: companyId, variety_id: dto.variety_id, approval_status: 'APPROVED' },
      order: { effective_from: 'DESC' },
    });
    const activeBase = rules.find(
      (r) =>
        r.effective_from <= evalDate && (!r.effective_to || r.effective_to >= evalDate),
    );
    if (!activeBase) {
      throw new NotFoundException(
        `No active approved base price found for ${variety.name} on ${evalDate} (expired/draft prices are blocked)`,
      );
    }

    let ratePerKg = Number(activeBase.base_price_per_kg_lkr);
    const basePrice = ratePerKg;

    // 2. Check Farmer Agreement (if approved, within quantity & date, and override_general_pricing enabled)
    let appliedFarmerAgreement: M12FarmerPriceAgreementEntity | null = null;
    if (dto.farmer_id) {
      const agrs = await this.farmerAgrRepo.find({
        where: {
          company_id: companyId,
          farmer_id: dto.farmer_id,
          variety_id: dto.variety_id,
          status: 'APPROVED',
        },
      });
      const eligible = agrs.find(
        (a) =>
          a.effective_from <= evalDate &&
          a.effective_to >= evalDate &&
          Number(a.used_quantity_kg) + dto.quantity_kg <= Number(a.max_quantity_kg),
      );
      if (eligible) {
        if (eligible.override_general_pricing) {
          appliedFarmerAgreement = eligible;
          const agrRate = Number(eligible.negotiated_rate_per_kg);
          adjustments.push({
            rule_type: 'FARMER_AGREEMENT_OVERRIDE',
            rule_id: eligible.id,
            rule_code: eligible.agreement_code,
            method: 'EXPLICIT_OVERRIDE',
            delta_lkr_per_kg: round2(agrRate - basePrice),
          });
          ratePerKg = agrRate;
        } else {
          warnings.push(
            `Approved farmer agreement ${eligible.agreement_code} exists but override_general_pricing is disabled; general pricing applied`,
          );
        }
      }
    }

    // 3. Quality Grade adjustment (if provided and not bypassed by exclusive farmer agreement)
    if (dto.grade_code && !appliedFarmerAgreement) {
      const grade = await this.gradeRepo.findOne({
        where: { company_id: companyId, grade_code: dto.grade_code.toUpperCase(), is_active: true },
      });
      if (grade) {
        const delta = applyAdjustment(ratePerKg, grade.adjustment_method, Number(grade.adjustment_value));
        ratePerKg = round2(ratePerKg + delta);
        adjustments.push({
          rule_type: 'QUALITY_GRADE',
          rule_id: grade.id,
          rule_code: grade.grade_code,
          method: grade.adjustment_method,
          delta_lkr_per_kg: delta,
        });
      }
    }

    // 4. Moisture Standard adjustment (conflict-checked; max one rule when allow_stacking=false)
    if (dto.moisture_pct !== undefined && !appliedFarmerAgreement) {
      const standards = await this.moistureRepo.find({
        where: { company_id: companyId, approval_status: 'APPROVED' },
      });
      const matching = standards.filter(
        (s) =>
          (!s.variety_id || s.variety_id === dto.variety_id) &&
          s.effective_from <= evalDate &&
          (!s.effective_to || s.effective_to >= evalDate) &&
          dto.moisture_pct! >= Number(s.min_moisture_pct) &&
          dto.moisture_pct! <= Number(s.max_moisture_pct),
      );
      if (matching.length > 1 && matching.some((m) => !m.allow_stacking)) {
        throw new ConflictException(
          `Pricing rule conflict: ${matching.length} moisture standards match ${dto.moisture_pct}% with stacking disabled`,
        );
      }
      for (const m of matching) {
        if (m.rejection_threshold_pct && dto.moisture_pct > Number(m.rejection_threshold_pct)) {
          warnings.push(
            `Moisture ${dto.moisture_pct}% exceeds rejection threshold (${m.rejection_threshold_pct}%)`,
          );
        }
        const delta = applyAdjustment(ratePerKg, m.adjustment_method, Number(m.adjustment_value));
        ratePerKg = round2(ratePerKg + delta);
        adjustments.push({
          rule_type: 'MOISTURE_STANDARD',
          rule_id: m.id,
          rule_code: m.standard_code,
          method: m.adjustment_method,
          delta_lkr_per_kg: delta,
        });
      }
    }

    // 5. Location adjustment (highest priority matching rule)
    if (dto.district && !appliedFarmerAgreement) {
      const locRules = await this.locationRepo.find({
        where: { company_id: companyId, district: dto.district.trim(), approval_status: 'APPROVED' },
        order: { priority_order: 'ASC' },
      });
      const locMatch = locRules.find(
        (l) =>
          (!l.variety_id || l.variety_id === dto.variety_id) &&
          l.effective_from <= evalDate &&
          (!l.effective_to || l.effective_to >= evalDate),
      );
      if (locMatch) {
        const delta = applyAdjustment(
          ratePerKg,
          locMatch.adjustment_method,
          Number(locMatch.adjustment_value),
        );
        ratePerKg = round2(ratePerKg + delta);
        adjustments.push({
          rule_type: 'LOCATION_RULE',
          rule_id: locMatch.id,
          rule_code: locMatch.rule_code,
          method: `${locMatch.adjustment_method} (priority ${locMatch.priority_order})`,
          delta_lkr_per_kg: delta,
        });
      }
    }

    const finalRate = Math.max(0, round2(ratePerKg));
    return {
      is_simulation: true,
      variety_id: variety.id,
      variety_name: variety.name,
      evaluation_date: evalDate,
      quantity_kg: dto.quantity_kg,
      base_price_per_kg_lkr: basePrice,
      adjustments,
      suggested_final_rate_per_kg_lkr: finalRate,
      estimated_total_lkr: round2(finalRate * dto.quantity_kg),
      currency: 'LKR',
      price_unit: 'KG',
      base_price_rule_id: activeBase.id,
      applied_farmer_agreement_id: appliedFarmerAgreement?.id ?? null,
      warnings,
      calculation_timestamp: new Date().toISOString(),
    };
  }

  async getDashboard(companyId: string) {
    const today = new Date().toISOString().slice(0, 10);
    const [varieties, baseRules, grades, moistureStandards, locationRules, agreements, history] =
      await Promise.all([
        this.varietyRepo.find({ where: { company_id: companyId }, order: { variety_code: 'ASC' } }),
        this.baseRuleRepo.find({ where: { company_id: companyId }, order: { effective_from: 'DESC' } }),
        this.gradeRepo.find({ where: { company_id: companyId }, order: { grade_code: 'ASC' } }),
        this.moistureRepo.find({ where: { company_id: companyId }, order: { min_moisture_pct: 'ASC' } }),
        this.locationRepo.find({ where: { company_id: companyId }, order: { priority_order: 'ASC' } }),
        this.farmerAgrRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
        this.historyRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
      ]);

    const activePrices = baseRules.filter(
      (r) =>
        r.approval_status === 'APPROVED' &&
        r.effective_from <= today &&
        (!r.effective_to || r.effective_to >= today),
    );
    const expiredPrices = baseRules.filter((r) => r.effective_to && r.effective_to < today);

    return {
      summary: {
        active_varieties: varieties.filter((v) => v.status === 'active').length,
        active_approved_prices: activePrices.length,
        pending_price_approvals:
          baseRules.filter((r) => r.approval_status === 'PENDING_APPROVAL').length +
          locationRules.filter((l) => l.approval_status === 'PENDING_APPROVAL').length +
          agreements.filter((a) => a.status === 'PENDING_APPROVAL').length,
        expired_prices: expiredPrices.length,
        quality_grades: grades.filter((g) => g.is_active).length,
        moisture_standards: moistureStandards.length,
        location_rules: locationRules.length,
        farmer_agreements: agreements.length,
      },
      grades,
      moisture_standards: moistureStandards,
      location_rules: locationRules,
      farmer_agreements: agreements,
      history,
    };
  }
}
