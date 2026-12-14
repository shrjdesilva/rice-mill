import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemConfigEntity } from './entities/system-config.entity.js';
import {
  ListSystemConfigDto,
  UpsertSystemConfigDto,
} from './dto/system-config.dto.js';
import { AuditService } from '../audit/audit.service.js';

const DEFAULT_CONFIGS: Array<{
  category: string;
  config_key: string;
  config_value: Record<string, unknown> | string | number | boolean;
  description: string;
}> = [
  {
    category: 'currency',
    config_key: 'default_currency',
    config_value: 'LKR',
    description: 'Primary operating currency (Sri Lankan Rupee)',
  },
  {
    category: 'general',
    config_key: 'default_timezone',
    config_value: 'Asia/Colombo',
    description: 'Default operational timezone',
  },
  {
    category: 'financial_year',
    config_key: 'financial_year_start_month',
    config_value: 4,
    description: 'Sri Lankan standard financial year start month (April = 4)',
  },
  {
    category: 'uom',
    config_key: 'base_weight_unit',
    config_value: 'kg',
    description: 'Base weight unit of measure for paddy and rice',
  },
  {
    category: 'business_rules',
    config_key: 'default_milling_recovery_benchmark_percent',
    config_value: 60,
    description: 'Configurable planning benchmark only (never guaranteed output)',
  },
  {
    category: 'business_rules',
    config_key: 'variance_review_threshold_percent',
    config_value: 2,
    description: 'Unexplained production variance percentage triggering mandatory approval',
  },
  {
    category: 'numbering',
    config_key: 'document_prefixes',
    config_value: {
      farmer: 'FRM',
      shop: 'SHP',
      paddy_lot: 'LOT',
      production_batch: 'BATCH',
      finished_goods: 'FG',
      weighbridge_ticket: 'WB',
      sales_invoice: 'INV',
      credit_note: 'CN',
    },
    description: 'Configurable document numbering prefixes',
  },
  {
    category: 'tax',
    config_key: 'tax_rates',
    config_value: {
      vat_enabled: false,
      vat_percent: 0,
      sscl_enabled: false,
      sscl_percent: 0,
      note: 'Verify applicable Sri Lankan tax rules before enabling in production',
    },
    description: 'Configurable Sri Lankan tax rules (must be verified before production)',
  },
];

@Injectable()
export class SystemConfigService {
  constructor(
    @InjectRepository(SystemConfigEntity)
    private readonly configRepository: Repository<SystemConfigEntity>,
    private readonly auditService: AuditService,
  ) {}

  async listConfigs(
    companyId: string,
    filters: ListSystemConfigDto = {},
  ): Promise<SystemConfigEntity[]> {
    const qb = this.configRepository
      .createQueryBuilder('cfg')
      .where('cfg.company_id = :companyId', { companyId })
      .orderBy('cfg.category', 'ASC')
      .addOrderBy('cfg.config_key', 'ASC');

    if (filters.category?.trim()) {
      qb.andWhere('cfg.category = :category', {
        category: filters.category.trim(),
      });
    }
    if (filters.mill_id) {
      qb.andWhere('cfg.mill_id = :millId', { millId: filters.mill_id });
    }

    return qb.getMany();
  }

  async upsertConfig(
    companyId: string,
    actorUserId: string,
    dto: UpsertSystemConfigDto,
  ): Promise<SystemConfigEntity> {
    const scopeKey = dto.mill_id ? `mill:${dto.mill_id}` : 'company';
    const key = dto.config_key.trim();

    const existing = await this.configRepository.findOne({
      where: {
        company_id: companyId,
        scope_key: scopeKey,
        config_key: key,
      },
    });

    const oldValues = existing
      ? {
          category: existing.category,
          config_value: existing.config_value,
          description: existing.description,
        }
      : undefined;

    const entity = existing
      ? Object.assign(existing, {
          category: dto.category,
          config_value: dto.config_value,
          description: dto.description ?? existing.description,
          updated_by: actorUserId,
        })
      : this.configRepository.create({
          company_id: companyId,
          mill_id: dto.mill_id ?? null,
          scope_key: scopeKey,
          category: dto.category,
          config_key: key,
          config_value: dto.config_value,
          description: dto.description ?? null,
          updated_by: actorUserId,
        });

    const saved = await this.configRepository.save(entity);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: existing ? 'SYSTEM_CONFIG_UPDATED' : 'SYSTEM_CONFIG_CREATED',
      entity_type: 'system_config',
      entity_id: saved.id,
      old_values: oldValues,
      new_values: {
        category: saved.category,
        scope_key: saved.scope_key,
        config_key: saved.config_key,
        config_value: saved.config_value,
      },
    });

    return saved;
  }

  async seedDefaults(
    companyId: string,
    actorUserId: string,
  ): Promise<{ created: number; total: number }> {
    let created = 0;
    for (const def of DEFAULT_CONFIGS) {
      const existing = await this.configRepository.findOne({
        where: {
          company_id: companyId,
          scope_key: 'company',
          config_key: def.config_key,
        },
      });
      if (!existing) {
        await this.upsertConfig(companyId, actorUserId, {
          category: def.category,
          config_key: def.config_key,
          config_value: def.config_value,
          description: def.description,
        });
        created += 1;
      }
    }
    return { created, total: DEFAULT_CONFIGS.length };
  }
}
