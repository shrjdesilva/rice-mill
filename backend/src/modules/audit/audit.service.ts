import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AuditLogEntity,
  ApprovalWorkflowEntity,
  ApiAuditTrailEntity,
} from './entities/audit.entity.js';
import { ListApprovalWorkflowsDto, ListAuditLogsDto } from './dto/audit.dto.js';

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

  async listAuditLogs(filters: ListAuditLogsDto = {}): Promise<{
    data: AuditLogEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 25;

    const qb = this.auditLogRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user')
      .orderBy('log.timestamp', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.entity_type?.trim()) {
      qb.andWhere('log.entity_type = :entityType', {
        entityType: filters.entity_type.trim(),
      });
    }
    if (filters.action?.trim()) {
      qb.andWhere('log.action = :action', { action: filters.action.trim() });
    }
    if (filters.user_id?.trim()) {
      qb.andWhere('log.user_id = :userId', { userId: filters.user_id.trim() });
    }
    if (filters.search?.trim()) {
      const q = `%${filters.search.trim()}%`;
      qb.andWhere(
        '(log.action LIKE :q OR log.entity_type LIKE :q OR log.entity_id LIKE :q OR log.reason LIKE :q OR user.email LIKE :q)',
        { q },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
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

  async listApprovalWorkflows(filters: ListApprovalWorkflowsDto = {}): Promise<{
    data: ApprovalWorkflowEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 25;

    const qb = this.approvalWorkflowRepository
      .createQueryBuilder('wf')
      .leftJoinAndSelect('wf.submitted_by_user', 'submittedBy')
      .leftJoinAndSelect('wf.assigned_to_user', 'assignedTo')
      .orderBy('wf.submitted_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.status?.trim()) {
      qb.andWhere('wf.status = :status', { status: filters.status.trim() });
    }
    if (filters.workflow_type?.trim()) {
      qb.andWhere('wf.workflow_type = :workflowType', {
        workflowType: filters.workflow_type.trim(),
      });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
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

  async approveWorkflow(
    workflowId: string,
    approvalReason: string,
    actorUserId?: string,
  ): Promise<ApprovalWorkflowEntity> {
    const workflow = await this.approvalWorkflowRepository.findOneBy({
      id: workflowId,
    } as any);

    if (!workflow) {
      throw new NotFoundException('Approval workflow not found');
    }

    if (workflow.status !== 'pending') {
      throw new BadRequestException('Only pending approval workflows can be approved');
    }

    if (actorUserId && workflow.submitted_by === actorUserId) {
      throw new ForbiddenException('Segregation of duties: submitter cannot self-approve');
    }

    workflow.status = 'approved';
    workflow.approval_reason = approvalReason;
    workflow.approved_at = new Date();

    const saved = await this.approvalWorkflowRepository.save(workflow);

    if (actorUserId) {
      await this.logAction({
        user_id: actorUserId,
        action: 'APPROVAL_APPROVED',
        entity_type: workflow.entity_type,
        entity_id: workflow.entity_id,
        approval_id: workflow.id,
        reason: approvalReason,
        new_values: { status: 'approved', workflow_type: workflow.workflow_type },
      });
    }

    return saved;
  }

  async rejectWorkflow(
    workflowId: string,
    approvalReason: string,
    actorUserId?: string,
  ): Promise<ApprovalWorkflowEntity> {
    const workflow = await this.approvalWorkflowRepository.findOneBy({
      id: workflowId,
    } as any);

    if (!workflow) {
      throw new NotFoundException('Approval workflow not found');
    }

    if (workflow.status !== 'pending') {
      throw new BadRequestException('Only pending approval workflows can be rejected');
    }

    if (actorUserId && workflow.submitted_by === actorUserId) {
      throw new ForbiddenException('Segregation of duties: submitter cannot self-review');
    }

    workflow.status = 'rejected';
    workflow.approval_reason = approvalReason;
    workflow.rejected_at = new Date();

    const saved = await this.approvalWorkflowRepository.save(workflow);

    if (actorUserId) {
      await this.logAction({
        user_id: actorUserId,
        action: 'APPROVAL_REJECTED',
        entity_type: workflow.entity_type,
        entity_id: workflow.entity_id,
        approval_id: workflow.id,
        reason: approvalReason,
        new_values: { status: 'rejected', workflow_type: workflow.workflow_type },
      });
    }

    return saved;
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
