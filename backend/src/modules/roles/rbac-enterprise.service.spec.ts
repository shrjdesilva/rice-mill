import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  DEFAULT_SOD_CONFLICTS,
  RbacEnterpriseService,
  STANDARD_ROLE_TEMPLATES,
} from './rbac-enterprise.service.js';

function createMockRepo() {
  return {
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
    count: vi.fn(async () => 0),
    create: vi.fn((d: any) => ({ ...d })),
    save: vi.fn(async (d: any) => ({ id: d.id || 'mock-id', ...d })),
  };
}

describe('RbacEnterpriseService (M06 – Enterprise RBAC Engine)', () => {
  let service: RbacEnterpriseService;
  let dataSource: { query: ReturnType<typeof vi.fn> };
  let roleRepo: ReturnType<typeof createMockRepo>;
  let permRepo: ReturnType<typeof createMockRepo>;
  let userRoleRepo: ReturnType<typeof createMockRepo>;
  let overrideRepo: ReturnType<typeof createMockRepo>;
  let scopeRepo: ReturnType<typeof createMockRepo>;
  let templateRepo: ReturnType<typeof createMockRepo>;
  let delegationRepo: ReturnType<typeof createMockRepo>;
  let conflictRepo: ReturnType<typeof createMockRepo>;
  let auditRepo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    dataSource = { query: vi.fn(async () => []) };
    roleRepo = createMockRepo();
    permRepo = createMockRepo();
    userRoleRepo = createMockRepo();
    overrideRepo = createMockRepo();
    scopeRepo = createMockRepo();
    templateRepo = createMockRepo();
    delegationRepo = createMockRepo();
    conflictRepo = createMockRepo();
    auditRepo = createMockRepo();

    service = new RbacEnterpriseService(
      dataSource as any,
      roleRepo as any,
      permRepo as any,
      userRoleRepo as any,
      overrideRepo as any,
      scopeRepo as any,
      templateRepo as any,
      delegationRepo as any,
      conflictRepo as any,
      auditRepo as any,
    );
  });

  it('blocks self-grant privilege escalation and enforces SoD on GRANT override approval while DENY activates immediately', async () => {
    permRepo.findOne.mockResolvedValue({ id: 'p-1', module: 'finance', action: 'approve' });

    await expect(
      service.createOverride(
        'comp-1',
        { user_id: 'u-1', permission_id: 'p-1', effect: 'GRANT', reason: 'Self grant attempt' },
        'u-1',
      ),
    ).rejects.toThrow(ForbiddenException);

    // Explicit DENY activates immediately
    const deny = await service.createOverride(
      'comp-1',
      { user_id: 'u-2', permission_id: 'p-1', effect: 'DENY', reason: 'Restrict finance approval' },
      'admin-1',
    );
    expect(deny.status).toBe('ACTIVE');

    // GRANT starts as PENDING_APPROVAL and blocks self-approval
    const grant = await service.createOverride(
      'comp-1',
      { user_id: 'u-2', permission_id: 'p-1', effect: 'GRANT', reason: 'Temporary coverage' },
      'admin-1',
    );
    expect(grant.status).toBe('PENDING_APPROVAL');

    overrideRepo.findOne.mockResolvedValue(grant);
    await expect(service.approveOverride('comp-1', grant.id, 'admin-1')).rejects.toThrow(
      ForbiddenException,
    );

    const active = await service.approveOverride('comp-1', grant.id, 'admin-2');
    expect(active.status).toBe('ACTIVE');
  });

  it('seeds all 15 editable role templates and 4 default SoD conflict rules', async () => {
    await service.seedTemplates('comp-1');
    expect(templateRepo.save).toHaveBeenCalledTimes(STANDARD_ROLE_TEMPLATES.length);

    await service.seedConflictRules('comp-1');
    expect(conflictRepo.save).toHaveBeenCalledTimes(DEFAULT_SOD_CONFLICTS.length);
  });

  it('detects active SoD permission conflicts across a user roles', async () => {
    conflictRepo.find.mockResolvedValue([
      {
        conflict_code: 'SOD-002',
        name: 'Finance Post & Self-Approve',
        permission_a: 'finance:post',
        permission_b: 'finance:approve',
        severity: 'CRITICAL',
      },
    ]);
    dataSource.query.mockResolvedValue([
      { user_id: 'u-1', email: 'acc@mill.lk', perm: 'finance:post' },
      { user_id: 'u-1', email: 'acc@mill.lk', perm: 'finance:approve' },
    ]);

    const conflicts = await service.detectUserConflicts('comp-1');
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].conflict_code).toBe('SOD-002');
    expect(conflicts[0].severity).toBe('CRITICAL');
  });

  it('performs emergency immediate revocation of roles, overrides, delegations and sessions', async () => {
    await expect(
      service.emergencyRevokeUserAccess('comp-1', 'admin-1', 'Self revoke', 'admin-1'),
    ).rejects.toThrow(BadRequestException);

    const res = await service.emergencyRevokeUserAccess(
      'comp-1',
      'u-compromised',
      'Suspected credential leak',
      'admin-1',
    );
    expect(res.revoked).toBe(true);
    expect(dataSource.query).toHaveBeenCalledTimes(4);
    expect(auditRepo.save).toHaveBeenCalledOnce();
  });
});
