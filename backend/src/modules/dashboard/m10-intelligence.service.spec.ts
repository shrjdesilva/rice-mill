import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { M10IntelligenceService } from './m10-intelligence.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => ({ id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
  };
}

function buildService() {
  const dataSource = { query: vi.fn(async () => [{ ok: 1, cnt: 0 }]) };
  const notifRepo = makeRepo();
  const ruleRepo = makeRepo();
  const prefRepo = makeRepo();
  const layoutRepo = makeRepo();
  const schedRepo = makeRepo();

  const service = new M10IntelligenceService(
    dataSource as any,
    notifRepo as any,
    ruleRepo as any,
    prefRepo as any,
    layoutRepo as any,
    schedRepo as any,
  );
  return { service, dataSource, notifRepo, ruleRepo, prefRepo, layoutRepo, schedRepo };
}

describe('M10IntelligenceService (M10 Dashboard & Notification Management)', () => {
  it('blocks duplicate notifications by idempotency_key and never suppresses CRITICAL security alerts', async () => {
    const { service, notifRepo, prefRepo } = buildService();
    prefRepo.findOne.mockResolvedValue({ email_enabled: false });

    // CRITICAL security alert still sends even if user disabled email
    const crit = await service.dispatchNotification('comp-1', 'user-1', {
      category: 'SECURITY',
      priority: 'CRITICAL',
      channel: 'EMAIL',
      title: 'Critical Tamper Alert',
      message: 'Hash chain mismatch detected',
      idempotency_key: 'sec-evt-99',
    });
    expect(crit.delivery_status).toBe('SENT');

    // Duplicate idempotency key is rejected
    notifRepo.findOne.mockResolvedValueOnce({ notification_no: 'NTF-DUP' });
    await expect(
      service.dispatchNotification('comp-1', 'user-1', {
        category: 'SECURITY',
        priority: 'CRITICAL',
        title: 'Duplicate',
        message: 'Duplicate',
        idempotency_key: 'sec-evt-99',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('caps escalation levels to prevent unlimited reminder spam', async () => {
    const { service, notifRepo } = buildService();
    notifRepo.findOne.mockResolvedValue({
      id: 'n-1',
      company_id: 'comp-1',
      escalation_level: 3,
      priority: 'HIGH',
    });

    await expect(service.escalateNotification('comp-1', 'n-1', 3)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('seeds 7 Rice Mill notification rules and 3 Asia/Colombo scheduled reports', async () => {
    const { service } = buildService();
    const res = await service.seedDefaults('comp-1', 'user-admin');
    expect(res.rules_created).toBe(7);
    expect(res.schedules_created).toBe(3);
  });

  it('verifies live DB connectivity in IT System Health rather than returning fake green', async () => {
    const { service, dataSource } = buildService();
    const healthy = await service.getSystemHealth('comp-1');
    expect(healthy.status).toBe('HEALTHY');
    expect(healthy.database_connected).toBe(true);

    dataSource.query.mockRejectedValueOnce(new Error('DB down'));
    const degraded = await service.getSystemHealth('comp-1');
    expect(degraded.status).toBe('DEGRADED');
    expect(degraded.database_connected).toBe(false);
  });
});
