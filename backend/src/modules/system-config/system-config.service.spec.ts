import { describe, expect, it, vi } from 'vitest';
import { SystemConfigService } from './system-config.service.js';

describe('SystemConfigService', () => {
  it('upserts company-scoped configuration and logs an audit action', async () => {
    const configRepository = {
      findOne: vi.fn().mockResolvedValue(null),
      create: vi.fn((v) => ({ id: 'cfg-1', ...v })),
      save: vi.fn(async (v) => v),
    };
    const auditService = {
      logAction: vi.fn().mockResolvedValue(undefined),
    };

    const service = new SystemConfigService(
      configRepository as never,
      auditService as never,
    );

    const saved = await service.upsertConfig('comp-1', 'user-1', {
      category: 'business_rules',
      config_key: 'default_milling_recovery_benchmark_percent',
      config_value: 62,
      description: 'Updated recovery benchmark',
    });

    expect(saved.scope_key).toBe('company');
    expect(saved.config_value).toBe(62);
    expect(auditService.logAction).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'SYSTEM_CONFIG_CREATED',
        entity_type: 'system_config',
      }),
    );
  });
});
