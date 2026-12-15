import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ApprovalEngineService } from './approval-engine.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => ({ id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
  };
}

function buildService() {
  const authorityRepo = makeRepo();
  const workflowRepo = makeRepo();
  const stepRepo = makeRepo();
  const requestRepo = makeRepo();
  const decisionRepo = makeRepo();
  const delegationRepo = makeRepo();
  const emergencyRepo = makeRepo();
  const auditRepo = makeRepo();

  const service = new ApprovalEngineService(
    authorityRepo as any,
    workflowRepo as any,
    stepRepo as any,
    requestRepo as any,
    decisionRepo as any,
    delegationRepo as any,
    emergencyRepo as any,
    auditRepo as any,
  );

  return {
    service,
    authorityRepo,
    workflowRepo,
    stepRepo,
    requestRepo,
    decisionRepo,
    delegationRepo,
    emergencyRepo,
    auditRepo,
  };
}

describe('ApprovalEngineService (M07 Enterprise Approval & Authority)', () => {
  it('blocks administrators from granting themselves approval authority', async () => {
    const { service } = buildService();
    await expect(
      service.createAuthorityProfile('comp-1', 'user-1', {
        user_id: 'user-1',
        transaction_category: 'M13',
        transaction_type: 'PADDY_PURCHASE',
        max_amount: 500000,
        reason: 'Self grant attempt',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks multi-identity self-approval by both user_id and employee_id', async () => {
    const { service, requestRepo } = buildService();
    requestRepo.findOne.mockResolvedValue({
      id: 'req-1',
      company_id: 'comp-1',
      status: 'PENDING',
      submitted_by_user_id: 'user-a',
      submitted_by_employee_id: 'emp-99',
      amount: '100000.00',
      current_stage: 1,
      total_stages: 1,
    });

    // Different user_id, same employee_id
    await expect(
      service.decideRequest('comp-1', 'req-1', 'user-b', {
        action: 'APPROVE',
        comment: 'Trying to approve via second account',
        approver_employee_id: 'emp-99',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('detects transaction splitting on shared commitment_ref and blocks limit bypass', async () => {
    const { service, requestRepo, authorityRepo } = buildService();
    const req2 = {
      id: 'req-2',
      company_id: 'comp-1',
      module_code: 'M13',
      transaction_type: 'PADDY_PURCHASE',
      commitment_ref: 'COMMIT-2026-01',
      amount: '300000.00',
      quantity: null,
      currency: 'LKR',
      status: 'PENDING',
      current_stage: 1,
      total_stages: 1,
      submitted_by_user_id: 'user-req',
      submitted_by_employee_id: null,
      mill_id: null,
    };
    requestRepo.findOne.mockResolvedValue(req2);
    // Two split requests totaling 600,000 LKR under same commitment_ref
    requestRepo.find.mockResolvedValue([
      { id: 'req-1', amount: '300000.00', status: 'POSTING_PENDING' },
      req2,
    ]);
    // Approver only has 500,000 LKR limit
    authorityRepo.find.mockResolvedValue([
      {
        id: 'auth-1',
        company_id: 'comp-1',
        user_id: 'user-mgr',
        status: 'ACTIVE',
        transaction_category: 'M13',
        transaction_type: 'PADDY_PURCHASE',
        min_amount: '0.00',
        max_amount: '500000.00',
        max_quantity: null,
        daily_limit: null,
        mill_id: null,
        effective_from: new Date(Date.now() - 3600_000),
        effective_until: null,
      },
    ]);

    await expect(
      service.decideRequest('comp-1', 'req-2', 'user-mgr', {
        action: 'APPROVE',
        comment: 'Approving split batch',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('advances multi-stage sequential workflow, separates approval from posting, and blocks duplicate posting', async () => {
    const { service, requestRepo, authorityRepo } = buildService();
    const req: any = {
      id: 'req-ms',
      company_id: 'comp-1',
      module_code: 'M16',
      transaction_type: 'FARMER_PAYMENT',
      commitment_ref: null,
      amount: '250000.00',
      quantity: null,
      currency: 'LKR',
      status: 'PENDING',
      current_stage: 1,
      total_stages: 2,
      submitted_by_user_id: 'user-clerk',
      submitted_by_employee_id: null,
      mill_id: null,
    };
    requestRepo.findOne.mockResolvedValue(req);
    authorityRepo.find.mockResolvedValue([
      {
        id: 'auth-fin',
        company_id: 'comp-1',
        user_id: 'user-approver-1',
        status: 'ACTIVE',
        transaction_category: 'M16',
        transaction_type: 'FARMER_PAYMENT',
        min_amount: '0.00',
        max_amount: '1000000.00',
        max_quantity: null,
        daily_limit: null,
        mill_id: null,
        effective_from: new Date(Date.now() - 3600_000),
        effective_until: null,
      },
    ]);

    // Stage 1 -> PARTIALLY_APPROVED
    const r1 = await service.decideRequest('comp-1', 'req-ms', 'user-approver-1', {
      action: 'APPROVE',
      comment: 'Stage 1 verified',
    });
    expect(r1.request.status).toBe('PARTIALLY_APPROVED');
    expect(r1.request.current_stage).toBe(2);

    // Cannot post while PARTIALLY_APPROVED
    await expect(service.markPosted('comp-1', 'req-ms', 'user-poster')).rejects.toThrow(
      BadRequestException,
    );

    // Stage 2 -> POSTING_PENDING
    const r2 = await service.decideRequest('comp-1', 'req-ms', 'user-approver-1', {
      action: 'APPROVE',
      comment: 'Stage 2 final approval',
    });
    expect(r2.request.status).toBe('POSTING_PENDING');

    // Authorized posting -> POSTED
    const posted = await service.markPosted('comp-1', 'req-ms', 'user-poster');
    expect(posted.status).toBe('POSTED');

    // Duplicate posting blocked
    await expect(service.markPosted('comp-1', 'req-ms', 'user-poster')).rejects.toThrow(
      ConflictException,
    );
  });

  it('enforces independent post-event review on emergency approvals and seeds all 9 Rice Mill workflows', async () => {
    const { service, emergencyRepo } = buildService();
    const seeded = await service.seedDefaultWorkflows('comp-1', 'user-admin');
    expect(seeded.created).toBe(9);

    emergencyRepo.findOne.mockResolvedValue({
      id: 'emg-1',
      company_id: 'comp-1',
      authorized_by: 'user-agm',
      post_review_status: 'PENDING_REVIEW',
    });

    // Self-review blocked
    await expect(
      service.reviewEmergencyApproval('comp-1', 'emg-1', 'user-agm', {
        post_review_status: 'REVIEWED',
        review_notes: 'Self review',
      }),
    ).rejects.toThrow(ForbiddenException);

    // Independent auditor review succeeds
    const reviewed = await service.reviewEmergencyApproval('comp-1', 'emg-1', 'user-auditor', {
      post_review_status: 'REVIEWED',
      review_notes: 'Verified repair invoice and breakdown log',
    });
    expect(reviewed.post_review_status).toBe('REVIEWED');
  });
});
