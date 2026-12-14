import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AuditService } from './audit.service.js';

function createAuditService(workflow: any = null) {
  const auditLogRepository = {
    create: vi.fn((v) => v),
    save: vi.fn(async (v) => ({ id: 'log-1', ...v })),
  };
  const approvalWorkflowRepository = {
    findOneBy: vi.fn().mockResolvedValue(workflow),
    save: vi.fn(async (v) => v),
  };
  const apiAuditTrailRepository = {};

  return {
    service: new AuditService(
      auditLogRepository as never,
      approvalWorkflowRepository as never,
      apiAuditTrailRepository as never,
    ),
    auditLogRepository,
    approvalWorkflowRepository,
  };
}

describe('AuditService approval workflows', () => {
  it('blocks self-approval via segregation of duties', async () => {
    const { service } = createAuditService({
      id: 'wf-1',
      workflow_type: 'credit_exception',
      entity_type: 'shop',
      entity_id: 'shop-1',
      submitted_by: 'user-1',
      status: 'pending',
    });

    await expect(
      service.approveWorkflow('wf-1', 'looks fine', 'user-1'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('approves pending workflow for a different approver and logs audit event', async () => {
    const { service, auditLogRepository } = createAuditService({
      id: 'wf-1',
      workflow_type: 'credit_exception',
      entity_type: 'shop',
      entity_id: 'shop-1',
      submitted_by: 'user-1',
      status: 'pending',
    });

    const result = await service.approveWorkflow('wf-1', 'AGM approved', 'user-2');
    expect(result.status).toBe('approved');
    expect(auditLogRepository.save).toHaveBeenCalledTimes(1);
  });

  it('rejects approving an already finalized workflow', async () => {
    const { service } = createAuditService({
      id: 'wf-2',
      submitted_by: 'user-1',
      status: 'approved',
    });

    await expect(
      service.approveWorkflow('wf-2', 'again', 'user-2'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
