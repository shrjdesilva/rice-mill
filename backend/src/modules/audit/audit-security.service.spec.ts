import { describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { AuditSecurityService } from './audit-security.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => ({ id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
  };
}

function buildService() {
  const eventRepo = makeRepo();
  const ruleRepo = makeRepo();
  const incidentRepo = makeRepo();
  const deviceRepo = makeRepo();
  const exportRepo = makeRepo();
  const retentionRepo = makeRepo();

  const service = new AuditSecurityService(
    eventRepo as any,
    ruleRepo as any,
    incidentRepo as any,
    deviceRepo as any,
    exportRepo as any,
    retentionRepo as any,
  );

  return { service, eventRepo, ruleRepo, incidentRepo, deviceRepo, exportRepo, retentionRepo };
}

describe('AuditSecurityService (M08 Audit & Security Management)', () => {
  it('links security events in a SHA-256 hash chain and detects tampering', async () => {
    const { service, eventRepo } = buildService();
    const chain: any[] = [];
    eventRepo.find.mockImplementation(async (opts?: any) => {
      if (opts?.order?.created_at === 'DESC') {
        return chain.length > 0 ? [chain[chain.length - 1]] : [];
      }
      return chain;
    });
    eventRepo.save.mockImplementation(async (x) => {
      const saved = { ...x, id: `evt-${chain.length + 1}` };
      chain.push(saved);
      return saved;
    });

    await service.recordSecurityEvent('comp-1', 'user-1', {
      category: 'FINANCIAL',
      entity_type: 'journal_entries',
      entity_id: 'je-1',
      summary: 'Journal posted',
    });
    await service.recordSecurityEvent('comp-1', 'user-2', {
      category: 'APPROVAL',
      outcome: 'BLOCKED',
      entity_type: 'm07_approval_requests',
      entity_id: 'req-9',
      summary: 'Self-approval blocked',
    });

    const intact = await service.verifyHashChainIntegrity('comp-1');
    expect(intact.valid).toBe(true);
    expect(intact.total_events_checked).toBe(2);

    // Tamper with first event summary silently
    chain[0].summary = 'Tampered summary';
    const tampered = await service.verifyHashChainIntegrity('comp-1');
    expect(tampered.valid).toBe(false);
    expect(tampered.tampered_event_ids).toContain('evt-1');
  });

  it('seeds 6 default security alert rules and 4 retention policies', async () => {
    const { service } = buildService();
    const res = await service.seedDefaults('comp-1', 'user-admin');
    expect(res.rules_created).toBe(6);
    expect(res.policies_created).toBe(4);
  });

  it('requires resolution notes when closing or resolving a security incident', async () => {
    const { service, incidentRepo } = buildService();
    incidentRepo.findOne.mockResolvedValue({
      id: 'inc-1',
      company_id: 'comp-1',
      incident_no: 'INC-100',
      status: 'OPEN',
      severity: 'HIGH',
    });

    await expect(
      service.updateIncidentStatus('comp-1', 'inc-1', 'user-sec', {
        status: 'RESOLVED',
      }),
    ).rejects.toThrow(BadRequestException);

    const resolved = await service.updateIncidentStatus('comp-1', 'inc-1', 'user-sec', {
      status: 'RESOLVED',
      resolution_notes: 'Account locked and password reset verified',
    });
    expect(resolved.status).toBe('RESOLVED');
  });

  it('logs controlled evidence exports with SHA-256 checksum', async () => {
    const { service, eventRepo, exportRepo } = buildService();
    eventRepo.find.mockResolvedValue([{ id: 'evt-1', category: 'FINANCIAL', summary: 'Test' }]);

    const exported = await service.exportEvidence('comp-1', 'user-auditor', {
      export_type: 'AUDIT_EVIDENCE',
      format: 'JSON',
      reason: 'Quarterly internal audit review',
    });

    expect(exported.checksum_sha256).toHaveLength(64);
    expect(exported.records).toHaveLength(1);
    expect(exportRepo.save).toHaveBeenCalledTimes(1);
  });
});
