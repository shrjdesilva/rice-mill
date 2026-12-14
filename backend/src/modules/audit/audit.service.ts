import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogEntity, ApprovalWorkflowEntity, ApiAuditTrailEntity } from './entities/audit.entity.js';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLogEntity)
    private auditLogRepository: Repository<AuditLogEntity>,
    @InjectRepository(ApprovalWorkflowEntity)
    private approvalWorkflowRepository: Repository<ApprovalWorkflowEntity>,
    @InjectRepository(ApiAuditTrailEntity)
    private apiAuditTrailRepository: Repository<ApiAuditTrailEntity>,
  ) {}

  async logAction(auditData: {
    user_id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    old_values?: Record<string, any>;
    new_values?: Record<string, any>;
    reason?: string;
    source_device?: string;
    source_ip?: string;
    approval_id?: string;
    metadata?: Record<string, any>;
  }): Promise<AuditLogEntity> {
    const auditLog = this.auditLogRepository.create({
      ...auditData,
      timestamp: new Date(),
    });

    return this.auditLogRepository.save(auditLog);
  }

  async getAuditHistory(entityType: string, entityId: string): Promise<AuditLogEntity[]> {
    return this.auditLogRepository.find({
      where: { entity_type: entityType, entity_id: entityId } as any,
      order: { created_at: 'DESC' } as any,
      relations: ['user'],
    });
  }

  async getUserAuditHistory(userId: string, limit: number = 100): Promise<AuditLogEntity[]> {
    return this.auditLogRepository.find({
      where: { user_id: userId } as any,
      order: { created_at: 'DESC' } as any,
      take: limit,
      relations: ['user'],
    });
  }

  async createApprovalWorkflow(workflowData: {
    workflow_type: string;
    entity_id: string;
    entity_type: string;
    submitted_by: string;
    submission_reason?: string;
    assigned_to?: string;
    approval_level?: string;
    metadata?: Record<string, any>;
  }): Promise<ApprovalWorkflowEntity> {
    const workflow = this.approvalWorkflowRepository.create({
      ...workflowData,
      status: 'pending',
      submitted_at: new Date(),
    });

    return this.approvalWorkflowRepository.save(workflow);
  }

  async getPendingApprovals(assignedToUserId: string): Promise<ApprovalWorkflowEntity[]> {
    return this.approvalWorkflowRepository.find({
      where: {
        assigned_to: assignedToUserId,
        status: 'pending',
      } as any,
      order: { submitted_at: 'ASC' },
      relations: ['submitted_by_user'],
    });
  }

  async approveWorkflow(workflowId: string, approvalReason: string): Promise<ApprovalWorkflowEntity> {
    const workflow = await this.approvalWorkflowRepository.findOneBy({
      id: workflowId,
    } as any);

    if (!workflow) {
      throw new Error('Approval workflow not found');
    }

    workflow.status = 'approved';
    workflow.approval_reason = approvalReason;
    workflow.approved_at = new Date();

    return this.approvalWorkflowRepository.save(workflow);
  }

  async rejectWorkflow(workflowId: string, approvalReason: string): Promise<ApprovalWorkflowEntity> {
    const workflow = await this.approvalWorkflowRepository.findOneBy({
      id: workflowId,
    } as any);

    if (!workflow) {
      throw new Error('Approval workflow not found');
    }

    workflow.status = 'rejected';
    workflow.approval_reason = approvalReason;
    workflow.rejected_at = new Date();

    return this.approvalWorkflowRepository.save(workflow);
  }

  async logApiCall(apiData: {
    user_id?: string;
    method: string;
    endpoint: string;
    status_code: number;
    request_body?: Record<string, any>;
    response_body?: Record<string, any>;
    error_code?: string;
    error_message?: string;
    response_time_ms?: number;
    source_device?: string;
    source_ip?: string;
  }): Promise<ApiAuditTrailEntity> {
    const trail = this.apiAuditTrailRepository.create({
      ...apiData,
      timestamp: new Date(),
    });

    return this.apiAuditTrailRepository.save(trail);
  }

  async getApiAuditTrail(limit: number = 1000, offset: number = 0): Promise<ApiAuditTrailEntity[]> {
    return this.apiAuditTrailRepository.find({
      order: { timestamp: 'DESC' },
      take: limit,
      skip: offset,
      relations: ['user'],
    });
  }
}
