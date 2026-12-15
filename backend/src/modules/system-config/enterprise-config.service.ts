import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  M09ConfigBackupEntity,
  M09ConfigDefinitionEntity,
  M09ConfigVersionEntity,
  M09DocumentNumberingRuleEntity,
  M09IntegrationConfigEntity,
  M09NotificationRuleEntity,
  M09UomDefinitionEntity,
} from './entities/enterprise-config.entity.js';
import {
  ConvertM09UomDto,
  CreateM09ChangeRequestDto,
  ResolveM09EffectiveDto,
  UpsertM09IntegrationDto,
  UpsertM09NumberingRuleDto,
} from './dto/enterprise-config.dto.js';
import { AuditSecurityService } from '../audit/audit-security.service.js';

const DEFAULT_DEFINITIONS = [
  {
    config_key: 'general.timezone',
    category: 'GENERAL',
    module_code: 'M09',
    value_type: 'STRING',
    description: 'Default operational display timezone (stored in UTC)',
    default_value_json: 'Asia/Colombo',
    permitted_scopes_json: ['COMPANY'],
    centrally_enforced: true,
    requires_approval: true,
  },
  {
    config_key: 'general.supported_languages',
    category: 'LOCALIZATION',
    module_code: 'M09',
    value_type: 'JSON',
    description: 'Supported UI and document languages',
    default_value_json: ['en', 'si', 'ta'],
    permitted_scopes_json: ['COMPANY'],
    centrally_enforced: false,
    requires_approval: false,
  },
  {
    config_key: 'procurement.paddy_moisture_warning_pct',
    category: 'PROCUREMENT',
    module_code: 'M13',
    value_type: 'NUMBER',
    description: 'Configurable paddy moisture warning threshold (%) — mill overridable',
    default_value_json: 14,
    permitted_scopes_json: ['COMPANY', 'MILL'],
    centrally_enforced: false,
    requires_approval: true,
  },
  {
    config_key: 'procurement.require_weighbridge_ticket',
    category: 'PROCUREMENT',
    module_code: 'M13',
    value_type: 'BOOLEAN',
    description: 'Require verified weighbridge ticket before accepting mill-gate paddy',
    default_value_json: true,
    permitted_scopes_json: ['COMPANY', 'MILL'],
    centrally_enforced: true,
    requires_approval: true,
  },
  {
    config_key: 'weighbridge.xk315a_default_baud',
    category: 'WEIGHBRIDGE',
    module_code: 'M14',
    value_type: 'NUMBER',
    description: 'Initial XK315A RS232 baud rate reference (verify against actual device)',
    default_value_json: 9600,
    permitted_scopes_json: ['COMPANY', 'MILL'],
    centrally_enforced: false,
    requires_approval: false,
  },
  {
    config_key: 'weighbridge.manual_weight_requires_approval',
    category: 'WEIGHBRIDGE',
    module_code: 'M14',
    value_type: 'BOOLEAN',
    description: 'Require supervisor approval for manual weight fallback entries',
    default_value_json: true,
    permitted_scopes_json: ['COMPANY'],
    centrally_enforced: true,
    requires_approval: true,
  },
  {
    config_key: 'production.planning_yield_benchmark_pct',
    category: 'PRODUCTION',
    module_code: 'M20',
    value_type: 'NUMBER',
    description: 'Planning reference only (60% = 600g/kg paddy); never guaranteed actual output',
    default_value_json: 60,
    permitted_scopes_json: ['COMPANY', 'MILL'],
    centrally_enforced: false,
    requires_approval: true,
  },
  {
    config_key: 'production.variance_review_threshold_pct',
    category: 'PRODUCTION',
    module_code: 'M20',
    value_type: 'NUMBER',
    description: 'Unexplained production variance % requiring mandatory management review',
    default_value_json: 2,
    permitted_scopes_json: ['COMPANY', 'MILL'],
    centrally_enforced: false,
    requires_approval: true,
  },
  {
    config_key: 'inventory.allow_negative_stock',
    category: 'INVENTORY',
    module_code: 'M25',
    value_type: 'BOOLEAN',
    description: 'Centrally enforced negative stock policy',
    default_value_json: false,
    permitted_scopes_json: ['COMPANY'],
    centrally_enforced: true,
    requires_approval: true,
  },
  {
    config_key: 'packaging.default_bag_sizes_kg',
    category: 'PACKAGING',
    module_code: 'M24',
    value_type: 'JSON',
    description: 'Default active retail/bulk bag sizes (kg); extensible via M24',
    default_value_json: [5, 25],
    permitted_scopes_json: ['COMPANY', 'MILL'],
    centrally_enforced: false,
    requires_approval: true,
  },
  {
    config_key: 'sales.return_eligibility_days',
    category: 'SALES',
    module_code: 'M34',
    value_type: 'NUMBER',
    description: 'Configurable shop stock rotation/return eligibility window (days)',
    default_value_json: 30,
    permitted_scopes_json: ['COMPANY', 'BRANCH'],
    centrally_enforced: false,
    requires_approval: true,
  },
  {
    config_key: 'credit.allow_partial_bill_allocation',
    category: 'CREDIT',
    module_code: 'M35',
    value_type: 'BOOLEAN',
    description: 'Allow partial payments and multi-invoice bill-to-bill allocation',
    default_value_json: true,
    permitted_scopes_json: ['COMPANY'],
    centrally_enforced: true,
    requires_approval: true,
  },
  {
    config_key: 'finance.inventory_valuation_method',
    category: 'FINANCE',
    module_code: 'M36',
    value_type: 'STRING',
    description: 'Approved inventory valuation method (WEIGHTED_AVERAGE or FIFO)',
    default_value_json: 'WEIGHTED_AVERAGE',
    permitted_scopes_json: ['COMPANY'],
    centrally_enforced: true,
    requires_approval: true,
  },
  {
    config_key: 'tax.sri_lanka_rates_placeholder',
    category: 'TAX',
    module_code: 'M36',
    value_type: 'JSON',
    description: 'Must be configured and verified by qualified tax personnel before production',
    default_value_json: { vat_enabled: false, vat_rate_pct: 0, sscl_enabled: false, sscl_rate_pct: 0 },
    permitted_scopes_json: ['COMPANY'],
    centrally_enforced: true,
    requires_approval: true,
  },
  {
    config_key: 'offline.max_local_queue_size',
    category: 'OFFLINE',
    module_code: 'M30',
    value_type: 'NUMBER',
    description: 'Maximum queued offline mobile/gateway transactions before forced sync',
    default_value_json: 500,
    permitted_scopes_json: ['COMPANY', 'MILL'],
    centrally_enforced: false,
    requires_approval: false,
  },
  {
    config_key: 'finance.base_currency',
    category: 'FINANCE',
    module_code: 'M36',
    value_type: 'STRING',
    description: 'Primary reporting currency',
    default_value_json: 'LKR',
    permitted_scopes_json: ['COMPANY'],
    centrally_enforced: true,
    requires_approval: true,
  },
];

const DEFAULT_NUMBERING_RULES = [
  { document_type: 'FARMER_ID', prefix: 'FRM', include_mill_code: false, include_year: false, min_digits: 6 },
  { document_type: 'PADDY_PURCHASE', prefix: 'PDP', include_mill_code: true, include_year: true, min_digits: 6 },
  { document_type: 'WEIGHBRIDGE_TICKET', prefix: 'WB', include_mill_code: true, include_year: true, min_digits: 6 },
  { document_type: 'GOODS_RECEIPT', prefix: 'GRN', include_mill_code: true, include_year: true, min_digits: 6 },
  { document_type: 'PRODUCTION_BATCH', prefix: 'BAT', include_mill_code: true, include_year: true, min_digits: 6 },
  { document_type: 'PACKING_ORDER', prefix: 'PKG', include_mill_code: true, include_year: true, min_digits: 6 },
  { document_type: 'SHOP_ID', prefix: 'SHP', include_mill_code: false, include_year: false, min_digits: 6 },
  { document_type: 'SALES_INVOICE', prefix: 'INV', include_mill_code: true, include_year: true, min_digits: 6 },
  { document_type: 'CREDIT_NOTE', prefix: 'CN', include_mill_code: true, include_year: true, min_digits: 6 },
  { document_type: 'JOURNAL_ENTRY', prefix: 'JE', include_mill_code: false, include_year: true, min_digits: 6 },
];

const DEFAULT_UOMS = [
  { uom_code: 'kg', name: 'Kilogram', uom_class: 'WEIGHT', is_base_unit: true, conversion_to_base: '1.000000' },
  { uom_code: 'g', name: 'Gram', uom_class: 'WEIGHT', is_base_unit: false, conversion_to_base: '0.001000' },
  { uom_code: 'MT', name: 'Metric Tonne', uom_class: 'WEIGHT', is_base_unit: false, conversion_to_base: '1000.000000' },
  { uom_code: 'L', name: 'Litre', uom_class: 'VOLUME', is_base_unit: true, conversion_to_base: '1.000000' },
  { uom_code: 'ml', name: 'Millilitre', uom_class: 'VOLUME', is_base_unit: false, conversion_to_base: '0.001000' },
  { uom_code: 'bag', name: 'Bag', uom_class: 'COUNT', is_base_unit: true, conversion_to_base: '1.000000' },
  { uom_code: 'pkt', name: 'Packet', uom_class: 'COUNT', is_base_unit: false, conversion_to_base: '1.000000' },
  { uom_code: 'box', name: 'Box', uom_class: 'COUNT', is_base_unit: false, conversion_to_base: '1.000000' },
];

const SECRET_KEY_PATTERN = /(password|secret|api_key|apikey|token|private_key)/i;

@Injectable()
export class EnterpriseConfigService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(M09ConfigDefinitionEntity)
    private readonly defRepo: Repository<M09ConfigDefinitionEntity>,
    @InjectRepository(M09ConfigVersionEntity)
    private readonly verRepo: Repository<M09ConfigVersionEntity>,
    @InjectRepository(M09DocumentNumberingRuleEntity)
    private readonly numRepo: Repository<M09DocumentNumberingRuleEntity>,
    @InjectRepository(M09UomDefinitionEntity)
    private readonly uomRepo: Repository<M09UomDefinitionEntity>,
    @InjectRepository(M09IntegrationConfigEntity)
    private readonly intRepo: Repository<M09IntegrationConfigEntity>,
    @InjectRepository(M09NotificationRuleEntity)
    private readonly notifRepo: Repository<M09NotificationRuleEntity>,
    @InjectRepository(M09ConfigBackupEntity)
    private readonly backupRepo: Repository<M09ConfigBackupEntity>,
    private readonly auditSecurity: AuditSecurityService,
  ) {}

  async seedDefaults(companyId: string, actorUserId: string) {
    let definitionsCreated = 0;
    for (const d of DEFAULT_DEFINITIONS) {
      const exists = await this.defRepo.findOne({
        where: { company_id: companyId, config_key: d.config_key },
      });
      if (exists) continue;
      await this.defRepo.save(
        this.defRepo.create({
          company_id: companyId,
          ...d,
          sensitivity: 'INTERNAL',
          is_active: true,
        }),
      );
      definitionsCreated++;
    }

    let numberingCreated = 0;
    for (const n of DEFAULT_NUMBERING_RULES) {
      const exists = await this.numRepo.findOne({
        where: { company_id: companyId, document_type: n.document_type },
      });
      if (exists) continue;
      await this.numRepo.save(
        this.numRepo.create({
          company_id: companyId,
          ...n,
          current_seq: '0',
          is_active: true,
          updated_by: actorUserId,
        }),
      );
      numberingCreated++;
    }

    let uomsCreated = 0;
    for (const u of DEFAULT_UOMS) {
      const exists = await this.uomRepo.findOne({
        where: { company_id: companyId, uom_code: u.uom_code },
      });
      if (exists) continue;
      await this.uomRepo.save(
        this.uomRepo.create({
          company_id: companyId,
          ...u,
          is_active: true,
        }),
      );
      uomsCreated++;
    }

    return {
      definitions_created: definitionsCreated,
      numbering_created: numberingCreated,
      uoms_created: uomsCreated,
    };
  }

  async createChangeRequest(
    companyId: string,
    actorUserId: string,
    dto: CreateM09ChangeRequestDto,
  ) {
    const def = await this.defRepo.findOne({
      where: { company_id: companyId, config_key: dto.config_key, is_active: true },
    });
    if (!def) {
      throw new NotFoundException(
        `Configuration definition '${dto.config_key}' not found (uncontrolled keys are blocked)`,
      );
    }

    if (def.centrally_enforced && dto.scope_type !== 'COMPANY') {
      throw new ForbiddenException(
        `Configuration '${dto.config_key}' is centrally enforced and cannot be overridden at ${dto.scope_type} scope`,
      );
    }

    if (!def.permitted_scopes_json.includes(dto.scope_type)) {
      throw new BadRequestException(
        `Scope '${dto.scope_type}' is not permitted for '${dto.config_key}' (allowed: ${def.permitted_scopes_json.join(', ')})`,
      );
    }

    const scopeId = dto.scope_type === 'COMPANY' ? 'COMPANY' : (dto.scope_id || '').trim();
    if (dto.scope_type !== 'COMPANY' && !scopeId) {
      throw new BadRequestException(`scope_id is required for ${dto.scope_type} overrides`);
    }

    const existing = await this.verRepo.find({
      where: {
        company_id: companyId,
        config_key: dto.config_key,
        scope_type: dto.scope_type,
        scope_id: scopeId,
      },
      order: { version_no: 'DESC' },
    });

    const nextVersion = existing.length > 0 ? existing[0].version_no + 1 : 1;
    const currentActive = existing.find((v) => v.status === 'ACTIVE');
    const effectiveFrom = dto.effective_from ? new Date(dto.effective_from) : new Date();
    const effectiveUntil = dto.effective_until ? new Date(dto.effective_until) : null;
    if (effectiveUntil && effectiveUntil <= effectiveFrom) {
      throw new BadRequestException('effective_until must be after effective_from');
    }

    const now = new Date();
    const initialStatus = def.requires_approval
      ? 'SUBMITTED'
      : effectiveFrom > now
        ? 'SCHEDULED'
        : 'ACTIVE';

    if (initialStatus === 'ACTIVE' && currentActive) {
      currentActive.status = 'SUPERSEDED';
      await this.verRepo.save(currentActive);
    }

    const saved = await this.verRepo.save(
      this.verRepo.create({
        company_id: companyId,
        config_key: dto.config_key,
        scope_type: dto.scope_type,
        scope_id: scopeId,
        version_no: nextVersion,
        previous_value_json: currentActive ? currentActive.new_value_json : def.default_value_json,
        new_value_json: dto.new_value,
        status: initialStatus,
        effective_from: effectiveFrom,
        effective_until: effectiveUntil,
        reason: dto.reason,
        created_by: actorUserId,
        approved_by: initialStatus === 'SUBMITTED' ? null : actorUserId,
        approved_at: initialStatus === 'SUBMITTED' ? null : now,
      }),
    );

    await this.auditSecurity.recordSecurityEvent(companyId, actorUserId, {
      category: 'CONFIG',
      severity: def.requires_approval ? 'MEDIUM' : 'LOW',
      outcome: 'SUCCESS',
      module_code: 'M09',
      entity_type: 'm09_config_versions',
      entity_id: saved.id,
      previous_values_json: { value: saved.previous_value_json },
      new_values_json: { value: saved.new_value_json, status: saved.status },
      summary: `Config ${saved.config_key} (${saved.scope_type}) v${saved.version_no} -> ${saved.status}: ${dto.reason}`,
    });

    return saved;
  }

  async approveChangeRequest(companyId: string, versionId: string, approverUserId: string) {
    const ver = await this.verRepo.findOne({
      where: { id: versionId, company_id: companyId },
    });
    if (!ver) throw new NotFoundException('Configuration change request not found');
    if (ver.status !== 'SUBMITTED') {
      throw new BadRequestException(`Only SUBMITTED changes can be approved (current: ${ver.status})`);
    }
    if (ver.created_by === approverUserId) {
      throw new ForbiddenException(
        'Segregation of Duties violation: cannot self-approve your own configuration change',
      );
    }

    const now = new Date();
    const targetStatus = new Date(ver.effective_from) > now ? 'SCHEDULED' : 'ACTIVE';

    if (targetStatus === 'ACTIVE') {
      const priorActives = await this.verRepo.find({
        where: {
          company_id: companyId,
          config_key: ver.config_key,
          scope_type: ver.scope_type,
          scope_id: ver.scope_id,
          status: 'ACTIVE',
        },
      });
      for (const old of priorActives) {
        old.status = 'SUPERSEDED';
        await this.verRepo.save(old);
      }
    }

    ver.status = targetStatus;
    ver.approved_by = approverUserId;
    ver.approved_at = now;
    const saved = await this.verRepo.save(ver);

    await this.auditSecurity.recordSecurityEvent(companyId, approverUserId, {
      category: 'CONFIG',
      severity: 'MEDIUM',
      outcome: 'SUCCESS',
      module_code: 'M09',
      entity_type: 'm09_config_versions',
      entity_id: saved.id,
      new_values_json: { status: saved.status, value: saved.new_value_json },
      summary: `Approved config ${saved.config_key} v${saved.version_no} -> ${saved.status}`,
    });

    return saved;
  }

  async rejectChangeRequest(
    companyId: string,
    versionId: string,
    approverUserId: string,
    reason: string,
  ) {
    const ver = await this.verRepo.findOne({
      where: { id: versionId, company_id: companyId },
    });
    if (!ver) throw new NotFoundException('Configuration change request not found');
    if (ver.status !== 'SUBMITTED') {
      throw new BadRequestException('Only SUBMITTED changes can be rejected');
    }
    ver.status = 'REJECTED';
    ver.approved_by = approverUserId;
    ver.approved_at = new Date();
    ver.reason = `${ver.reason} [Rejected: ${reason}]`;
    return this.verRepo.save(ver);
  }

  async resolveEffectiveValue(companyId: string, query: ResolveM09EffectiveDto) {
    const def = await this.defRepo.findOne({
      where: { company_id: companyId, config_key: query.config_key },
    });
    if (!def) throw new NotFoundException(`Configuration key '${query.config_key}' not defined`);

    const now = new Date();
    const candidates = await this.verRepo.find({
      where: { company_id: companyId, config_key: query.config_key },
      order: { version_no: 'DESC' },
    });

    const isEffective = (v: M09ConfigVersionEntity) => {
      if (!['ACTIVE', 'SCHEDULED'].includes(v.status)) return false;
      if (new Date(v.effective_from) > now) return false;
      if (v.effective_until && new Date(v.effective_until) <= now) return false;
      return true;
    };

    const scopeOrder: Array<{ scope_type: string; scope_id: string }> = [];
    if (!def.centrally_enforced) {
      if (query.warehouse_id) scopeOrder.push({ scope_type: 'WAREHOUSE', scope_id: query.warehouse_id });
      if (query.branch_id) scopeOrder.push({ scope_type: 'BRANCH', scope_id: query.branch_id });
      if (query.mill_id) scopeOrder.push({ scope_type: 'MILL', scope_id: query.mill_id });
    }
    scopeOrder.push({ scope_type: 'COMPANY', scope_id: 'COMPANY' });

    for (const s of scopeOrder) {
      const match = candidates.find(
        (v) => v.scope_type === s.scope_type && v.scope_id === s.scope_id && isEffective(v),
      );
      if (match) {
        return {
          config_key: def.config_key,
          effective_value: match.new_value_json,
          source_scope: match.scope_type,
          source_scope_id: match.scope_id,
          is_override: match.scope_type !== 'COMPANY',
          version_no: match.version_no,
          effective_from: match.effective_from,
          centrally_enforced: def.centrally_enforced,
        };
      }
    }

    return {
      config_key: def.config_key,
      effective_value: def.default_value_json,
      source_scope: 'SYSTEM_DEFAULT',
      source_scope_id: 'SYSTEM',
      is_override: false,
      version_no: 0,
      effective_from: def.created_at,
      centrally_enforced: def.centrally_enforced,
    };
  }

  private formatDocNumber(
    rule: M09DocumentNumberingRuleEntity,
    seq: number,
    millCode?: string,
  ): string {
    const parts = [rule.prefix];
    if (rule.include_mill_code && millCode) parts.push(millCode);
    if (rule.include_year) parts.push(String(new Date().getFullYear()));
    parts.push(String(seq).padStart(rule.min_digits, '0'));
    if (rule.suffix) parts.push(rule.suffix);
    return parts.join('-');
  }

  async previewNextNumber(companyId: string, documentType: string, millCode?: string) {
    const rule = await this.numRepo.findOne({
      where: { company_id: companyId, document_type: documentType, is_active: true },
    });
    if (!rule) throw new NotFoundException(`Numbering rule for '${documentType}' not found`);
    const nextSeq = Number(rule.current_seq) + 1;
    return {
      document_type: documentType,
      next_sequence: nextSeq,
      preview: this.formatDocNumber(rule, nextSeq, millCode),
    };
  }

  async issueNextNumber(companyId: string, documentType: string, millCode?: string) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(M09DocumentNumberingRuleEntity);
      const rule = await repo.findOne({
        where: { company_id: companyId, document_type: documentType, is_active: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!rule) throw new NotFoundException(`Numbering rule for '${documentType}' not found`);
      const nextSeq = Number(rule.current_seq) + 1;
      rule.current_seq = String(nextSeq);
      await repo.save(rule);
      return {
        document_type: documentType,
        sequence: nextSeq,
        issued_number: this.formatDocNumber(rule, nextSeq, millCode),
      };
    });
  }

  async upsertNumberingRule(
    companyId: string,
    actorUserId: string,
    dto: UpsertM09NumberingRuleDto,
  ) {
    let rule = await this.numRepo.findOne({
      where: { company_id: companyId, document_type: dto.document_type },
    });
    if (rule) {
      rule.prefix = dto.prefix;
      rule.suffix = dto.suffix ?? null;
      rule.include_mill_code = dto.include_mill_code ?? rule.include_mill_code;
      rule.include_year = dto.include_year ?? rule.include_year;
      rule.min_digits = dto.min_digits ?? rule.min_digits;
      rule.updated_by = actorUserId;
    } else {
      rule = this.numRepo.create({
        company_id: companyId,
        document_type: dto.document_type,
        prefix: dto.prefix,
        suffix: dto.suffix ?? null,
        include_mill_code: dto.include_mill_code ?? true,
        include_year: dto.include_year ?? true,
        min_digits: dto.min_digits ?? 6,
        current_seq: '0',
        is_active: true,
        updated_by: actorUserId,
      });
    }
    return this.numRepo.save(rule);
  }

  async convertUom(companyId: string, dto: ConvertM09UomDto) {
    const [from, to] = await Promise.all([
      this.uomRepo.findOne({ where: { company_id: companyId, uom_code: dto.from_uom, is_active: true } }),
      this.uomRepo.findOne({ where: { company_id: companyId, uom_code: dto.to_uom, is_active: true } }),
    ]);
    if (!from || !to) throw new NotFoundException('One or both UOM codes are not configured');
    if (from.uom_class !== to.uom_class) {
      throw new BadRequestException(
        `Invalid cross-class UOM conversion (${from.uom_class} -> ${to.uom_class}); use product-specific packaging rules instead`,
      );
    }
    const baseQty = dto.quantity * Number(from.conversion_to_base);
    const converted = baseQty / Number(to.conversion_to_base);
    return {
      from_uom: from.uom_code,
      to_uom: to.uom_code,
      input_quantity: dto.quantity,
      converted_quantity: Number(converted.toFixed(6)),
    };
  }

  async upsertIntegration(companyId: string, actorUserId: string, dto: UpsertM09IntegrationDto) {
    // Strip any plaintext secrets from config_json
    const sanitizedConfig: Record<string, any> = {};
    if (dto.config_json) {
      for (const [k, v] of Object.entries(dto.config_json)) {
        if (SECRET_KEY_PATTERN.test(k)) {
          throw new BadRequestException(
            `Plaintext secret field '${k}' is prohibited in config_json; use credential_ref instead`,
          );
        }
        sanitizedConfig[k] = v;
      }
    }

    let row = await this.intRepo.findOne({
      where: { company_id: companyId, integration_code: dto.integration_code },
    });
    if (row) {
      row.name = dto.name;
      row.integration_type = dto.integration_type;
      row.mill_id = dto.mill_id ?? null;
      row.environment = dto.environment ?? row.environment;
      row.endpoint_or_port = dto.endpoint_or_port;
      row.config_json = sanitizedConfig;
      row.credential_ref = dto.credential_ref ?? row.credential_ref;
      row.status = dto.status ?? row.status;
      row.updated_by = actorUserId;
    } else {
      row = this.intRepo.create({
        company_id: companyId,
        integration_code: dto.integration_code,
        name: dto.name,
        integration_type: dto.integration_type,
        mill_id: dto.mill_id ?? null,
        environment: dto.environment ?? 'PRODUCTION',
        endpoint_or_port: dto.endpoint_or_port,
        config_json: sanitizedConfig,
        credential_ref: dto.credential_ref ?? null,
        status: dto.status ?? 'INACTIVE',
        updated_by: actorUserId,
      });
    }
    return this.intRepo.save(row);
  }

  async createBackup(companyId: string, actorUserId: string, scopeLabel = 'COMPANY_ALL') {
    const [definitions, versions, numbering, uoms, integrations] = await Promise.all([
      this.defRepo.find({ where: { company_id: companyId } }),
      this.verRepo.find({ where: { company_id: companyId, status: 'ACTIVE' } }),
      this.numRepo.find({ where: { company_id: companyId } }),
      this.uomRepo.find({ where: { company_id: companyId } }),
      this.intRepo.find({ where: { company_id: companyId } }),
    ]);

    // Never include plaintext secrets in backups (only sanitized metadata & credential_ref)
    const snapshot = {
      captured_at: new Date().toISOString(),
      definitions_count: definitions.length,
      active_versions: versions,
      numbering_rules: numbering,
      uoms,
      integrations_metadata: integrations.map((i) => ({
        integration_code: i.integration_code,
        name: i.name,
        integration_type: i.integration_type,
        endpoint_or_port: i.endpoint_or_port,
        credential_ref: i.credential_ref,
        status: i.status,
      })),
    };

    const checksum = createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
    const backup = await this.backupRepo.save(
      this.backupRepo.create({
        company_id: companyId,
        backup_code: `CFGBKP-${Date.now().toString(36).toUpperCase()}`,
        scope_label: scopeLabel,
        snapshot_json: snapshot,
        checksum_sha256: checksum,
        created_by: actorUserId,
      }),
    );

    await this.auditSecurity.recordSecurityEvent(companyId, actorUserId, {
      category: 'CONFIG',
      severity: 'LOW',
      outcome: 'SUCCESS',
      module_code: 'M09',
      entity_type: 'm09_config_backups',
      entity_id: backup.id,
      summary: `Created sanitized configuration backup ${backup.backup_code} (SHA-256: ${checksum.slice(0, 12)})`,
    });

    return backup;
  }

  async getDashboard(companyId: string) {
    const [definitions, versions, numbering, uoms, integrations, backups, notifications] =
      await Promise.all([
        this.defRepo.find({ where: { company_id: companyId }, order: { category: 'ASC', config_key: 'ASC' } }),
        this.verRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
        this.numRepo.find({ where: { company_id: companyId }, order: { document_type: 'ASC' } }),
        this.uomRepo.find({ where: { company_id: companyId }, order: { uom_class: 'ASC', uom_code: 'ASC' } }),
        this.intRepo.find({ where: { company_id: companyId }, order: { integration_code: 'ASC' } }),
        this.backupRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 20 }),
        this.notifRepo.find({ where: { company_id: companyId }, order: { rule_code: 'ASC' } }),
      ]);

    return {
      summary: {
        total_definitions: definitions.length,
        active_versions: versions.filter((v) => v.status === 'ACTIVE').length,
        pending_approvals: versions.filter((v) => v.status === 'SUBMITTED').length,
        scheduled_changes: versions.filter((v) => v.status === 'SCHEDULED').length,
        mill_overrides: versions.filter((v) => v.status === 'ACTIVE' && v.scope_type !== 'COMPANY').length,
        numbering_rules: numbering.length,
        uoms_configured: uoms.length,
        integrations_count: integrations.length,
        backups_count: backups.length,
      },
      definitions,
      versions,
      numbering_rules: numbering,
      uoms,
      integrations,
      backups,
      notifications,
    };
  }
}
