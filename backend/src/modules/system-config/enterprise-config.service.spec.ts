import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { EnterpriseConfigService } from './enterprise-config.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => ({ id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
  };
}

function buildService() {
  const defRepo = makeRepo();
  const verRepo = makeRepo();
  const numRepo = makeRepo();
  const uomRepo = makeRepo();
  const intRepo = makeRepo();
  const notifRepo = makeRepo();
  const backupRepo = makeRepo();
  const auditSecurity = { recordSecurityEvent: vi.fn(async () => ({})) };
  const dataSource = {
    transaction: vi.fn(async (cb: any) =>
      cb({ getRepository: () => numRepo }),
    ),
  };

  const service = new EnterpriseConfigService(
    dataSource as any,
    defRepo as any,
    verRepo as any,
    numRepo as any,
    uomRepo as any,
    intRepo as any,
    notifRepo as any,
    backupRepo as any,
    auditSecurity as any,
  );

  return { service, defRepo, verRepo, numRepo, uomRepo, intRepo, backupRepo, auditSecurity };
}

describe('EnterpriseConfigService (M09 System Configuration)', () => {
  it('blocks mill overrides on centrally enforced configs and resolves mill-over-company hierarchy', async () => {
    const { service, defRepo, verRepo } = buildService();

    // Centrally enforced config cannot be overridden at MILL scope
    defRepo.findOne.mockResolvedValueOnce({
      config_key: 'inventory.allow_negative_stock',
      centrally_enforced: true,
      permitted_scopes_json: ['COMPANY'],
      is_active: true,
    });
    await expect(
      service.createChangeRequest('comp-1', 'user-1', {
        config_key: 'inventory.allow_negative_stock',
        scope_type: 'MILL',
        scope_id: 'mill-A',
        new_value: true,
        reason: 'Attempted mill override',
      }),
    ).rejects.toThrow(ForbiddenException);

    // Mill override takes precedence over company default for non-enforced key
    defRepo.findOne.mockResolvedValueOnce({
      config_key: 'procurement.paddy_moisture_warning_pct',
      centrally_enforced: false,
      default_value_json: 14,
      created_at: new Date(),
    });
    verRepo.find.mockResolvedValueOnce([
      {
        scope_type: 'MILL',
        scope_id: 'mill-A',
        version_no: 2,
        new_value_json: 13.5,
        status: 'ACTIVE',
        effective_from: new Date(Date.now() - 3600_000),
        effective_until: null,
      },
      {
        scope_type: 'COMPANY',
        scope_id: 'COMPANY',
        version_no: 1,
        new_value_json: 14,
        status: 'ACTIVE',
        effective_from: new Date(Date.now() - 7200_000),
        effective_until: null,
      },
    ]);

    const resolved = await service.resolveEffectiveValue('comp-1', {
      config_key: 'procurement.paddy_moisture_warning_pct',
      mill_id: 'mill-A',
    });
    expect(resolved.effective_value).toBe(13.5);
    expect(resolved.source_scope).toBe('MILL');
    expect(resolved.is_override).toBe(true);
  });

  it('enforces SoD approval on restricted config changes and supports future scheduling', async () => {
    const { service, verRepo } = buildService();
    const futureDate = new Date(Date.now() + 86_400_000);
    verRepo.findOne.mockResolvedValue({
      id: 'ver-1',
      company_id: 'comp-1',
      config_key: 'production.planning_yield_benchmark_pct',
      scope_type: 'COMPANY',
      scope_id: 'COMPANY',
      version_no: 2,
      new_value_json: 62,
      status: 'SUBMITTED',
      effective_from: futureDate,
      created_by: 'user-creator',
    });

    // Self-approval blocked
    await expect(
      service.approveChangeRequest('comp-1', 'ver-1', 'user-creator'),
    ).rejects.toThrow(ForbiddenException);

    // Independent approver schedules future change
    const approved = await service.approveChangeRequest('comp-1', 'ver-1', 'user-agm');
    expect(approved.status).toBe('SCHEDULED');
  });

  it('validates UOM conversions and blocks invalid cross-class conversions', async () => {
    const { service, uomRepo } = buildService();
    uomRepo.findOne
      .mockResolvedValueOnce({ uom_code: 'MT', uom_class: 'WEIGHT', conversion_to_base: '1000.000000' })
      .mockResolvedValueOnce({ uom_code: 'kg', uom_class: 'WEIGHT', conversion_to_base: '1.000000' });

    const ok = await service.convertUom('comp-1', { from_uom: 'MT', to_uom: 'kg', quantity: 2.5 });
    expect(ok.converted_quantity).toBe(2500);

    uomRepo.findOne
      .mockResolvedValueOnce({ uom_code: 'bag', uom_class: 'COUNT', conversion_to_base: '1.000000' })
      .mockResolvedValueOnce({ uom_code: 'kg', uom_class: 'WEIGHT', conversion_to_base: '1.000000' });

    await expect(
      service.convertUom('comp-1', { from_uom: 'bag', to_uom: 'kg', quantity: 10 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects plaintext secrets in integration config_json and issues unique sequential document numbers', async () => {
    const { service, numRepo } = buildService();

    await expect(
      service.upsertIntegration('comp-1', 'user-admin', {
        integration_code: 'SMTP-1',
        name: 'Primary Email',
        integration_type: 'EMAIL_SMTP',
        endpoint_or_port: 'smtp.example.com:587',
        config_json: { smtp_password: 'leaked-plaintext-secret' },
      }),
    ).rejects.toThrow(BadRequestException);

    numRepo.findOne.mockResolvedValue({
      id: 'num-1',
      document_type: 'PADDY_PURCHASE',
      prefix: 'PDP',
      suffix: null,
      include_mill_code: true,
      include_year: true,
      min_digits: 6,
      current_seq: '4',
      is_active: true,
    });
    const issued = await service.issueNextNumber('comp-1', 'PADDY_PURCHASE', 'M01');
    expect(issued.sequence).toBe(5);
    expect(issued.issued_number).toMatch(/^PDP-M01-\d{4}-000005$/);
  });
});
