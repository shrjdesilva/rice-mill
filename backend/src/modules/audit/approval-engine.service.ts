import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  M07ApprovalAuditLogEntity,
  M07ApprovalDecisionEntity,
  M07ApprovalRequestEntity,
  M07AuthorityDelegationEntity,
  M07AuthorityProfileEntity,
  M07EmergencyApprovalEntity,
  M07WorkflowDefinitionEntity,
  M07WorkflowStepEntity,
} from './entities/approval-engine.entity.js';
import {
  CreateM07AuthorityProfileDto,
  CreateM07DelegationDto,
  CreateM07WorkflowDto,
  DecideM07ApprovalRequestDto,
  RecordM07EmergencyApprovalDto,
  ReviewM07EmergencyApprovalDto,
  SubmitM07ApprovalRequestDto,
} from './dto/approval-engine.dto.js';

const DEFAULT_RICE_MILL_WORKFLOWS = [
  {
    workflow_code: 'WF-M13-PADDY-PURCHASE',
    name: 'M13 Paddy Purchase & Rate Exception Approval',
    module_code: 'M13',
    transaction_type: 'PADDY_PURCHASE',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 12,
    escalation_role: 'AGM',
    steps: [
      { step_order: 1, stage_name: 'Mill Manager Verification', approver_type: 'ROLE', approver_ref: 'Mill Manager' },
      { step_order: 2, stage_name: 'AGM Final Approval', approver_type: 'AGM', approver_ref: 'AGM' },
    ],
  },
  {
    workflow_code: 'WF-M16-FARMER-PAYMENT',
    name: 'M16 Farmer Payment & Advance Settlement',
    module_code: 'M16',
    transaction_type: 'FARMER_PAYMENT',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 24,
    escalation_role: 'Finance Manager',
    steps: [
      { step_order: 1, stage_name: 'Accountant Head Office Check', approver_type: 'ROLE', approver_ref: 'Accountant' },
      { step_order: 2, stage_name: 'Finance Manager Approval', approver_type: 'ROLE', approver_ref: 'Finance Manager' },
    ],
  },
  {
    workflow_code: 'WF-M17-SUPPLIER-PO',
    name: 'M17 Purchase Order & Supplier Payment Approval',
    module_code: 'M17',
    transaction_type: 'PURCHASE_ORDER',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 24,
    escalation_role: 'AGM',
    steps: [
      { step_order: 1, stage_name: 'Procurement Verification', approver_type: 'ROLE', approver_ref: 'Procurement Officer' },
      { step_order: 2, stage_name: 'AGM Authorization', approver_type: 'AGM', approver_ref: 'AGM' },
    ],
  },
  {
    workflow_code: 'WF-M20-PROD-VARIANCE',
    name: 'M20 Production Variance & Process Loss Review',
    module_code: 'M20',
    transaction_type: 'PRODUCTION_VARIANCE',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 12,
    escalation_role: 'AGM',
    steps: [
      { step_order: 1, stage_name: 'Mill Manager Review', approver_type: 'ROLE', approver_ref: 'Mill Manager' },
      { step_order: 2, stage_name: 'AGM Exception Sign-off', approver_type: 'AGM', approver_ref: 'AGM' },
    ],
  },
  {
    workflow_code: 'WF-M24-PACKAGING-ADJ',
    name: 'M24 Packaging Wastage & Repacking Approval',
    module_code: 'M24',
    transaction_type: 'PACKAGING_ADJUSTMENT',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 12,
    escalation_role: 'Mill Manager',
    steps: [
      { step_order: 1, stage_name: 'Production Supervisor Verification', approver_type: 'ROLE', approver_ref: 'Production Supervisor' },
      { step_order: 2, stage_name: 'Mill Manager Approval', approver_type: 'ROLE', approver_ref: 'Mill Manager' },
    ],
  },
  {
    workflow_code: 'WF-M25-STOCK-ADJUSTMENT',
    name: 'M25 Stock Adjustment & Write-Off Control',
    module_code: 'M25',
    transaction_type: 'STOCK_ADJUSTMENT',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 24,
    escalation_role: 'AGM',
    steps: [
      { step_order: 1, stage_name: 'Mill Manager Inspection', approver_type: 'ROLE', approver_ref: 'Mill Manager' },
      { step_order: 2, stage_name: 'Finance & AGM Dual Sign-off', approver_type: 'AGM', approver_ref: 'AGM' },
    ],
  },
  {
    workflow_code: 'WF-M26-MAINTENANCE-REPAIR',
    name: 'M26 Equipment Repair & Maintenance Expense',
    module_code: 'M26',
    transaction_type: 'MAINTENANCE_EXPENSE',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 12,
    escalation_role: 'Mill Manager',
    steps: [
      { step_order: 1, stage_name: 'Mill Manager Approval', approver_type: 'ROLE', approver_ref: 'Mill Manager' },
    ],
  },
  {
    workflow_code: 'WF-M35-CREDIT-EXCEPTION',
    name: 'M29-M35 Shop Credit Exception & Return Credit Note',
    module_code: 'M35',
    transaction_type: 'CREDIT_EXCEPTION',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 12,
    escalation_role: 'AGM',
    steps: [
      { step_order: 1, stage_name: 'Sales Manager Review', approver_type: 'ROLE', approver_ref: 'Sales Manager' },
      { step_order: 2, stage_name: 'Finance / AGM Approval', approver_type: 'AGM', approver_ref: 'AGM' },
    ],
  },
  {
    workflow_code: 'WF-M36-FINANCE-JOURNAL',
    name: 'M36 Journal Entry, Payment & Period Close Approval',
    module_code: 'M36',
    transaction_type: 'FINANCE_JOURNAL',
    routing_mode: 'SEQUENTIAL',
    timeout_hours: 24,
    escalation_role: 'AGM',
    steps: [
      { step_order: 1, stage_name: 'Accountant Head Office Review', approver_type: 'ROLE', approver_ref: 'Accountant' },
      { step_order: 2, stage_name: 'Finance Manager / AGM Approval', approver_type: 'ROLE', approver_ref: 'Finance Manager' },
    ],
  },
];

@Injectable()
export class ApprovalEngineService {
  constructor(
    @InjectRepository(M07AuthorityProfileEntity)
    private readonly authorityRepo: Repository<M07AuthorityProfileEntity>,
    @InjectRepository(M07WorkflowDefinitionEntity)
    private readonly workflowRepo: Repository<M07WorkflowDefinitionEntity>,
    @InjectRepository(M07WorkflowStepEntity)
    private readonly stepRepo: Repository<M07WorkflowStepEntity>,
    @InjectRepository(M07ApprovalRequestEntity)
    private readonly requestRepo: Repository<M07ApprovalRequestEntity>,
    @InjectRepository(M07ApprovalDecisionEntity)
    private readonly decisionRepo: Repository<M07ApprovalDecisionEntity>,
    @InjectRepository(M07AuthorityDelegationEntity)
    private readonly delegationRepo: Repository<M07AuthorityDelegationEntity>,
    @InjectRepository(M07EmergencyApprovalEntity)
    private readonly emergencyRepo: Repository<M07EmergencyApprovalEntity>,
    @InjectRepository(M07ApprovalAuditLogEntity)
    private readonly auditRepo: Repository<M07ApprovalAuditLogEntity>,
  ) {}

  private async logAudit(
    companyId: string,
    actorUserId: string,
    action: string,
    targetType: string,
    targetId: string,
    reason?: string,
    previousState?: Record<string, any> | null,
    newState?: Record<string, any> | null,
  ) {
    const row = this.auditRepo.create({
      company_id: companyId,
      actor_user_id: actorUserId,
      action,
      target_type: targetType,
      target_id: targetId,
      previous_state_json: previousState ?? null,
      new_state_json: newState ?? null,
      reason: reason ?? null,
    });
    await this.auditRepo.save(row);
  }

  async getDashboard(companyId: string) {
    const [authorities, workflows, requests, delegations, emergencies, auditLogs] =
      await Promise.all([
        this.authorityRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
        this.workflowRepo.find({ where: { company_id: companyId }, order: { module_code: 'ASC', version_no: 'DESC' } }),
        this.requestRepo.find({ where: { company_id: companyId }, order: { submitted_at: 'DESC' }, take: 100 }),
        this.delegationRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
        this.emergencyRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
        this.auditRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
      ]);

    const pendingCount = requests.filter((r) =>
      ['PENDING', 'SUBMITTED', 'PARTIALLY_APPROVED'].includes(r.status),
    ).length;
    const approvedCount = requests.filter((r) =>
      ['APPROVED', 'POSTING_PENDING', 'POSTED'].includes(r.status),
    ).length;
    const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length;
    const returnedCount = requests.filter((r) => r.status === 'RETURNED').length;
    const postingPendingCount = requests.filter((r) => r.status === 'POSTING_PENDING').length;
    const pendingAmount = requests
      .filter((r) => ['PENDING', 'SUBMITTED', 'PARTIALLY_APPROVED'].includes(r.status))
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);

    return {
      summary: {
        active_authorities: authorities.filter((a) => a.status === 'ACTIVE').length,
        active_workflows: workflows.filter((w) => w.status === 'ACTIVE').length,
        pending_requests: pendingCount,
        approved_requests: approvedCount,
        rejected_requests: rejectedCount,
        returned_requests: returnedCount,
        posting_pending: postingPendingCount,
        active_delegations: delegations.filter((d) => d.status === 'ACTIVE').length,
        emergency_pending_review: emergencies.filter((e) => e.post_review_status === 'PENDING_REVIEW').length,
        pending_amount_lkr: Number(pendingAmount.toFixed(2)),
      },
      authorities,
      workflows,
      requests,
      delegations,
      emergencies,
      audit_logs: auditLogs,
    };
  }

  async createAuthorityProfile(
    companyId: string,
    actorUserId: string,
    dto: CreateM07AuthorityProfileDto,
  ) {
    if (dto.user_id === actorUserId) {
      throw new ForbiddenException(
        'Segregation of Duties violation: an administrator cannot grant themselves approval authority',
      );
    }
    const minAmt = dto.min_amount ?? 0;
    if (dto.max_amount < minAmt) {
      throw new BadRequestException('max_amount cannot be less than min_amount');
    }

    const code = `AUTH-${Date.now().toString(36).toUpperCase()}`;
    const profile = this.authorityRepo.create({
      company_id: companyId,
      authority_code: code,
      user_id: dto.user_id,
      employee_id: dto.employee_id ?? null,
      mill_id: dto.mill_id ?? null,
      branch_id: dto.branch_id ?? null,
      department_name: dto.department_name ?? null,
      transaction_category: dto.transaction_category,
      transaction_type: dto.transaction_type,
      currency: dto.currency ?? 'LKR',
      min_amount: minAmt.toFixed(2),
      max_amount: dto.max_amount.toFixed(2),
      max_quantity: dto.max_quantity !== undefined ? dto.max_quantity.toFixed(3) : null,
      daily_limit: dto.daily_limit !== undefined ? dto.daily_limit.toFixed(2) : null,
      monthly_limit: dto.monthly_limit !== undefined ? dto.monthly_limit.toFixed(2) : null,
      effective_from: dto.effective_from ? new Date(dto.effective_from) : new Date(),
      effective_until: dto.effective_until ? new Date(dto.effective_until) : null,
      status: 'ACTIVE',
      approved_by: actorUserId,
      reason: dto.reason,
    });

    const saved = await this.authorityRepo.save(profile);
    await this.logAudit(
      companyId,
      actorUserId,
      'AUTHORITY_PROFILE_CREATED',
      'm07_authority_profiles',
      saved.id,
      dto.reason,
      null,
      { authority_code: saved.authority_code, max_amount: saved.max_amount, user_id: saved.user_id },
    );
    return saved;
  }

  async revokeAuthorityProfile(
    companyId: string,
    profileId: string,
    actorUserId: string,
    reason: string,
  ) {
    const profile = await this.authorityRepo.findOne({
      where: { id: profileId, company_id: companyId },
    });
    if (!profile) throw new NotFoundException('Authority profile not found');

    const prevStatus = profile.status;
    profile.status = 'REVOKED';
    const saved = await this.authorityRepo.save(profile);
    await this.logAudit(
      companyId,
      actorUserId,
      'AUTHORITY_PROFILE_REVOKED',
      'm07_authority_profiles',
      saved.id,
      reason,
      { status: prevStatus },
      { status: 'REVOKED' },
    );
    return saved;
  }

  async seedDefaultWorkflows(companyId: string, actorUserId: string) {
    let created = 0;
    for (const def of DEFAULT_RICE_MILL_WORKFLOWS) {
      const exists = await this.workflowRepo.findOne({
        where: { company_id: companyId, workflow_code: def.workflow_code },
      });
      if (exists) continue;

      const wf = await this.workflowRepo.save(
        this.workflowRepo.create({
          company_id: companyId,
          workflow_code: def.workflow_code,
          name: def.name,
          module_code: def.module_code,
          transaction_type: def.transaction_type,
          version_no: 1,
          routing_mode: def.routing_mode,
          min_amount: '0.00',
          timeout_hours: def.timeout_hours,
          escalation_role: def.escalation_role,
          status: 'ACTIVE',
          created_by: actorUserId,
        }),
      );

      for (const s of def.steps) {
        await this.stepRepo.save(
          this.stepRepo.create({
            workflow_id: wf.id,
            step_order: s.step_order,
            stage_name: s.stage_name,
            approver_type: s.approver_type,
            approver_ref: s.approver_ref,
            min_approvers: 1,
            timeout_hours: def.timeout_hours,
            can_delegate: true,
          }),
        );
      }
      created++;
    }

    if (created > 0) {
      await this.logAudit(
        companyId,
        actorUserId,
        'WORKFLOWS_SEEDED',
        'm07_workflow_definitions',
        companyId,
        `Seeded ${created} default Rice Mill ERP approval workflows`,
      );
    }

    return { created, total_defaults: DEFAULT_RICE_MILL_WORKFLOWS.length };
  }

  async createWorkflow(companyId: string, actorUserId: string, dto: CreateM07WorkflowDto) {
    if (!dto.steps || dto.steps.length === 0) {
      throw new BadRequestException('Workflow must define at least one approval step');
    }

    const existingVersions = await this.workflowRepo.find({
      where: { company_id: companyId, workflow_code: dto.workflow_code },
      order: { version_no: 'DESC' },
    });
    const nextVersion = existingVersions.length > 0 ? existingVersions[0].version_no + 1 : 1;

    // Archive prior active version without modifying historical requests
    for (const old of existingVersions) {
      if (old.status === 'ACTIVE') {
        old.status = 'ARCHIVED';
        await this.workflowRepo.save(old);
      }
    }

    const wf = await this.workflowRepo.save(
      this.workflowRepo.create({
        company_id: companyId,
        workflow_code: dto.workflow_code,
        name: dto.name,
        module_code: dto.module_code,
        transaction_type: dto.transaction_type,
        version_no: nextVersion,
        routing_mode: dto.routing_mode ?? 'SEQUENTIAL',
        min_amount: (dto.min_amount ?? 0).toFixed(2),
        max_amount: dto.max_amount !== undefined ? dto.max_amount.toFixed(2) : null,
        min_quantity: dto.min_quantity !== undefined ? dto.min_quantity.toFixed(3) : null,
        mill_id: dto.mill_id ?? null,
        department_name: dto.department_name ?? null,
        timeout_hours: dto.timeout_hours ?? 24,
        escalation_role: dto.escalation_role ?? null,
        status: 'ACTIVE',
        created_by: actorUserId,
      }),
    );

    const savedSteps: M07WorkflowStepEntity[] = [];
    for (const s of dto.steps) {
      const step = await this.stepRepo.save(
        this.stepRepo.create({
          workflow_id: wf.id,
          step_order: s.step_order,
          stage_name: s.stage_name,
          approver_type: s.approver_type,
          approver_ref: s.approver_ref,
          min_approvers: s.min_approvers ?? 1,
          required_documents_json: s.required_documents ?? null,
          timeout_hours: s.timeout_hours ?? wf.timeout_hours,
          can_delegate: s.can_delegate ?? true,
        }),
      );
      savedSteps.push(step);
    }

    await this.logAudit(
      companyId,
      actorUserId,
      'WORKFLOW_CREATED',
      'm07_workflow_definitions',
      wf.id,
      `Version ${wf.version_no} of ${wf.workflow_code}`,
      null,
      { workflow_code: wf.workflow_code, version_no: wf.version_no, steps: savedSteps.length },
    );

    return { workflow: wf, steps: savedSteps };
  }

  async submitRequest(
    companyId: string,
    actorUserId: string,
    dto: SubmitM07ApprovalRequestDto,
  ) {
    if (dto.idempotency_key) {
      const duplicate = await this.requestRepo.findOne({
        where: { company_id: companyId, idempotency_key: dto.idempotency_key },
      });
      if (duplicate) {
        throw new ConflictException(
          `Duplicate approval request blocked by idempotency key (${duplicate.request_no})`,
        );
      }
    }

    const matchingWorkflow = await this.workflowRepo.findOne({
      where: {
        company_id: companyId,
        module_code: dto.module_code,
        transaction_type: dto.transaction_type,
        status: 'ACTIVE',
      },
      order: { version_no: 'DESC' },
    });

    const steps = matchingWorkflow
      ? await this.stepRepo.find({
          where: { workflow_id: matchingWorkflow.id },
          order: { step_order: 'ASC' },
        })
      : [];

    const requestNo = `APR-${dto.module_code}-${Date.now().toString(36).toUpperCase()}`;
    const req = this.requestRepo.create({
      company_id: companyId,
      request_no: requestNo,
      workflow_id: matchingWorkflow?.id ?? null,
      workflow_version_no: matchingWorkflow?.version_no ?? 1,
      workflow_snapshot_json: matchingWorkflow
        ? {
            workflow_code: matchingWorkflow.workflow_code,
            name: matchingWorkflow.name,
            version_no: matchingWorkflow.version_no,
            routing_mode: matchingWorkflow.routing_mode,
            steps: steps.map((s) => ({
              step_order: s.step_order,
              stage_name: s.stage_name,
              approver_type: s.approver_type,
              approver_ref: s.approver_ref,
            })),
          }
        : null,
      module_code: dto.module_code,
      transaction_type: dto.transaction_type,
      entity_type: dto.entity_type,
      entity_id: dto.entity_id,
      commitment_ref: dto.commitment_ref ?? null,
      idempotency_key: dto.idempotency_key ?? null,
      mill_id: dto.mill_id ?? null,
      department_name: dto.department_name ?? null,
      amount: dto.amount.toFixed(2),
      quantity: dto.quantity !== undefined ? dto.quantity.toFixed(3) : null,
      currency: dto.currency ?? 'LKR',
      current_stage: 1,
      total_stages: Math.max(steps.length, 1),
      status: 'PENDING',
      submitted_by_user_id: actorUserId,
      submitted_by_employee_id: dto.submitted_by_employee_id ?? null,
      submission_reason: dto.submission_reason,
      is_emergency: dto.is_emergency ?? false,
      submitted_at: new Date(),
    });

    const saved = await this.requestRepo.save(req);
    await this.logAudit(
      companyId,
      actorUserId,
      'APPROVAL_REQUEST_SUBMITTED',
      'm07_approval_requests',
      saved.id,
      dto.submission_reason,
      null,
      { request_no: saved.request_no, amount: saved.amount, total_stages: saved.total_stages },
    );
    return saved;
  }

  private async resolveApproverAuthority(
    companyId: string,
    approverUserId: string,
    request: M07ApprovalRequestEntity,
    effectiveAmount: number,
  ): Promise<{ profile: M07AuthorityProfileEntity; delegationId: string | null }> {
    const now = new Date();
    const directProfiles = await this.authorityRepo.find({
      where: { company_id: companyId, user_id: approverUserId, status: 'ACTIVE' },
    });

    const matchesProfile = (p: M07AuthorityProfileEntity) => {
      if (p.effective_from && new Date(p.effective_from) > now) return false;
      if (p.effective_until && new Date(p.effective_until) <= now) return false;
      if (p.mill_id && request.mill_id && p.mill_id !== request.mill_id) return false;
      const catMatch =
        p.transaction_category === 'ALL' ||
        p.transaction_category === request.module_code ||
        p.transaction_type === request.transaction_type ||
        p.transaction_type === 'ALL';
      if (!catMatch) return false;
      if (effectiveAmount < Number(p.min_amount)) return false;
      if (effectiveAmount > Number(p.max_amount)) return false;
      if (
        p.max_quantity !== null &&
        request.quantity !== null &&
        Number(request.quantity) > Number(p.max_quantity)
      ) {
        return false;
      }
      return true;
    };

    const direct = directProfiles.find(matchesProfile);
    if (direct) {
      return { profile: direct, delegationId: null };
    }

    // Check active non-expired delegations
    const delegations = await this.delegationRepo.find({
      where: { company_id: companyId, delegate_user_id: approverUserId, status: 'ACTIVE' },
    });
    for (const del of delegations) {
      if (new Date(del.start_at) > now || new Date(del.expires_at) <= now) continue;
      if (del.mill_id && request.mill_id && del.mill_id !== request.mill_id) continue;
      const origProfile = await this.authorityRepo.findOne({
        where: { id: del.authority_profile_id, company_id: companyId, status: 'ACTIVE' },
      });
      if (origProfile && matchesProfile(origProfile)) {
        return { profile: origProfile, delegationId: del.id };
      }
    }

    throw new ForbiddenException(
      `Approval authority limit exceeded or missing for ${request.transaction_type} (checked amount: ${effectiveAmount.toFixed(2)} ${request.currency})`,
    );
  }

  async decideRequest(
    companyId: string,
    requestId: string,
    actorUserId: string,
    dto: DecideM07ApprovalRequestDto,
  ) {
    const request = await this.requestRepo.findOne({
      where: { id: requestId, company_id: companyId },
    });
    if (!request) throw new NotFoundException('Approval request not found');

    if (dto.action === 'WITHDRAW') {
      if (request.submitted_by_user_id !== actorUserId) {
        throw new ForbiddenException('Only the original requester can withdraw an eligible request');
      }
      if (!['DRAFT', 'SUBMITTED', 'PENDING', 'RETURNED'].includes(request.status)) {
        throw new BadRequestException(`Cannot withdraw request in status ${request.status}`);
      }
      const prevStatus = request.status;
      request.status = 'WITHDRAWN';
      await this.requestRepo.save(request);
      await this.decisionRepo.save(
        this.decisionRepo.create({
          company_id: companyId,
          request_id: request.id,
          stage_no: request.current_stage,
          action: 'WITHDRAW',
          approver_user_id: actorUserId,
          approver_employee_id: dto.approver_employee_id ?? null,
          previous_status: prevStatus,
          new_status: 'WITHDRAWN',
          comment: dto.comment,
        }),
      );
      return request;
    }

    if (!['PENDING', 'SUBMITTED', 'PARTIALLY_APPROVED'].includes(request.status)) {
      throw new BadRequestException(`Request in status ${request.status} cannot be acted upon`);
    }

    // Multi-identity self-approval prevention (user ID + employee ID)
    const isSelfUser = request.submitted_by_user_id === actorUserId;
    const isSelfEmployee =
      Boolean(request.submitted_by_employee_id) &&
      Boolean(dto.approver_employee_id) &&
      request.submitted_by_employee_id === dto.approver_employee_id;

    if ((isSelfUser || isSelfEmployee) && ['APPROVE', 'ESCALATE'].includes(dto.action)) {
      throw new ForbiddenException(
        'Segregation of Duties violation: self-approval is strictly prohibited',
      );
    }

    const prevStatus = request.status;
    let authorityProfileId: string | null = null;
    let delegationId: string | null = null;
    let checkedAmount = Number(request.amount);

    if (dto.action === 'APPROVE') {
      // Transaction-splitting detection on shared commitment_ref
      if (request.commitment_ref) {
        const related = await this.requestRepo.find({
          where: { company_id: companyId, commitment_ref: request.commitment_ref },
        });
        const cumulative = related
          .filter((r) => !['REJECTED', 'CANCELLED', 'WITHDRAWN'].includes(r.status))
          .reduce((sum, r) => sum + Number(r.amount || 0), 0);
        checkedAmount = Math.max(checkedAmount, cumulative);
      }

      const resolved = await this.resolveApproverAuthority(
        companyId,
        actorUserId,
        request,
        checkedAmount,
      );
      authorityProfileId = resolved.profile.id;
      delegationId = resolved.delegationId;

      // Daily cumulative limit check
      if (resolved.profile.daily_limit !== null) {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const priorDecisions = await this.decisionRepo.find({
          where: { company_id: companyId, approver_user_id: actorUserId, action: 'APPROVE' },
        });
        const todayUsed = priorDecisions
          .filter((d) => new Date(d.decided_at) >= todayStart)
          .reduce((sum, d) => sum + Number(d.limit_checked_amount || 0), 0);
        if (todayUsed + Number(request.amount) > Number(resolved.profile.daily_limit)) {
          throw new ForbiddenException(
            `Daily cumulative approval limit (${resolved.profile.daily_limit}) would be exceeded`,
          );
        }
      }

      if (request.current_stage < request.total_stages) {
        request.current_stage += 1;
        request.status = 'PARTIALLY_APPROVED';
      } else {
        request.status = 'POSTING_PENDING';
        request.completed_at = new Date();
      }
    } else if (dto.action === 'REJECT') {
      request.status = 'REJECTED';
      request.completed_at = new Date();
    } else if (dto.action === 'RETURN_FOR_CORRECTION') {
      request.status = 'RETURNED';
    } else if (dto.action === 'REQUEST_INFO' || dto.action === 'ESCALATE') {
      // Keep status pending while recording decision
      request.status = prevStatus;
    }

    const updated = await this.requestRepo.save(request);
    const decision = await this.decisionRepo.save(
      this.decisionRepo.create({
        company_id: companyId,
        request_id: request.id,
        stage_no: request.current_stage,
        action: dto.action,
        approver_user_id: actorUserId,
        approver_employee_id: dto.approver_employee_id ?? null,
        authority_profile_id: authorityProfileId,
        delegation_id: delegationId,
        limit_checked_amount: dto.action === 'APPROVE' ? checkedAmount.toFixed(2) : null,
        previous_status: prevStatus,
        new_status: updated.status,
        comment: dto.comment,
      }),
    );

    await this.logAudit(
      companyId,
      actorUserId,
      `APPROVAL_${dto.action}`,
      'm07_approval_requests',
      request.id,
      dto.comment,
      { status: prevStatus },
      { status: updated.status, checked_amount: checkedAmount },
    );

    return { request: updated, decision };
  }

  async resubmitReturnedRequest(
    companyId: string,
    requestId: string,
    actorUserId: string,
    reason: string,
  ) {
    const request = await this.requestRepo.findOne({
      where: { id: requestId, company_id: companyId },
    });
    if (!request) throw new NotFoundException('Approval request not found');
    if (request.status !== 'RETURNED') {
      throw new BadRequestException('Only RETURNED requests can be resubmitted');
    }
    if (request.submitted_by_user_id !== actorUserId) {
      throw new ForbiddenException('Only the original requester can resubmit this request');
    }
    request.status = 'PENDING';
    request.submission_reason = reason;
    const saved = await this.requestRepo.save(request);
    await this.logAudit(
      companyId,
      actorUserId,
      'APPROVAL_REQUEST_RESUBMITTED',
      'm07_approval_requests',
      saved.id,
      reason,
      { status: 'RETURNED' },
      { status: 'PENDING' },
    );
    return saved;
  }

  async markPosted(companyId: string, requestId: string, actorUserId: string, reason?: string) {
    const request = await this.requestRepo.findOne({
      where: { id: requestId, company_id: companyId },
    });
    if (!request) throw new NotFoundException('Approval request not found');
    if (request.status === 'POSTED') {
      throw new ConflictException('Duplicate posting blocked: request is already POSTED');
    }
    if (!['APPROVED', 'POSTING_PENDING'].includes(request.status)) {
      throw new BadRequestException(
        `Cannot post request in status ${request.status}; full approval is required first`,
      );
    }
    const prev = request.status;
    request.status = 'POSTED';
    request.posted_by = actorUserId;
    request.posted_at = new Date();
    const saved = await this.requestRepo.save(request);
    await this.logAudit(
      companyId,
      actorUserId,
      'APPROVAL_REQUEST_POSTED',
      'm07_approval_requests',
      saved.id,
      reason ?? 'Authorized business module posting completed',
      { status: prev },
      { status: 'POSTED', posted_by: actorUserId },
    );
    return saved;
  }

  async getRequestDetails(companyId: string, requestId: string) {
    const request = await this.requestRepo.findOne({
      where: { id: requestId, company_id: companyId },
    });
    if (!request) throw new NotFoundException('Approval request not found');
    const decisions = await this.decisionRepo.find({
      where: { request_id: request.id, company_id: companyId },
      order: { decided_at: 'ASC' },
    });
    return { request, decisions };
  }

  async createDelegation(companyId: string, actorUserId: string, dto: CreateM07DelegationDto) {
    if (dto.delegate_user_id === actorUserId) {
      throw new BadRequestException('Cannot delegate approval authority to yourself');
    }
    const profile = await this.authorityRepo.findOne({
      where: { id: dto.authority_profile_id, company_id: companyId, status: 'ACTIVE' },
    });
    if (!profile) throw new NotFoundException('Active authority profile not found');
    if (profile.user_id !== actorUserId) {
      throw new ForbiddenException('You can only delegate your own active approval authority');
    }
    const startAt = new Date(dto.start_at);
    const expiresAt = new Date(dto.expires_at);
    if (expiresAt <= startAt) {
      throw new BadRequestException('Delegation expiry must be after start date');
    }

    const del = await this.delegationRepo.save(
      this.delegationRepo.create({
        company_id: companyId,
        delegator_user_id: actorUserId,
        delegator_employee_id: profile.employee_id,
        delegate_user_id: dto.delegate_user_id,
        delegate_employee_id: dto.delegate_employee_id ?? null,
        authority_profile_id: profile.id,
        transaction_category: profile.transaction_category,
        mill_id: dto.mill_id ?? profile.mill_id,
        branch_id: dto.branch_id ?? profile.branch_id,
        allow_onward_delegation: false,
        start_at: startAt,
        expires_at: expiresAt,
        reason: dto.reason,
        status: 'PENDING_APPROVAL',
      }),
    );

    await this.logAudit(
      companyId,
      actorUserId,
      'DELEGATION_REQUESTED',
      'm07_authority_delegations',
      del.id,
      dto.reason,
      null,
      { delegate_user_id: del.delegate_user_id, authority_profile_id: del.authority_profile_id },
    );
    return del;
  }

  async approveDelegation(companyId: string, delegationId: string, approverUserId: string) {
    const del = await this.delegationRepo.findOne({
      where: { id: delegationId, company_id: companyId },
    });
    if (!del) throw new NotFoundException('Delegation not found');
    if (del.delegator_user_id === approverUserId || del.delegate_user_id === approverUserId) {
      throw new ForbiddenException(
        'Segregation of Duties violation: neither delegator nor delegate can approve this delegation',
      );
    }
    del.status = 'ACTIVE';
    del.approved_by = approverUserId;
    const saved = await this.delegationRepo.save(del);
    await this.logAudit(
      companyId,
      approverUserId,
      'DELEGATION_APPROVED',
      'm07_authority_delegations',
      saved.id,
      'Delegation approved',
    );
    return saved;
  }

  async revokeDelegation(
    companyId: string,
    delegationId: string,
    actorUserId: string,
    reason: string,
  ) {
    const del = await this.delegationRepo.findOne({
      where: { id: delegationId, company_id: companyId },
    });
    if (!del) throw new NotFoundException('Delegation not found');
    del.status = 'REVOKED';
    const saved = await this.delegationRepo.save(del);
    await this.logAudit(
      companyId,
      actorUserId,
      'DELEGATION_REVOKED',
      'm07_authority_delegations',
      saved.id,
      reason,
    );
    return saved;
  }

  async recordEmergencyApproval(
    companyId: string,
    actorUserId: string,
    dto: RecordM07EmergencyApprovalDto,
  ) {
    const rec = await this.emergencyRepo.save(
      this.emergencyRepo.create({
        company_id: companyId,
        request_id: dto.request_id ?? null,
        emergency_category: dto.emergency_category,
        transaction_ref: dto.transaction_ref,
        emergency_reason: dto.emergency_reason,
        evidence_note: dto.evidence_note ?? null,
        authorized_by: actorUserId,
        amount: dto.amount.toFixed(2),
        post_review_status: 'PENDING_REVIEW',
      }),
    );

    await this.logAudit(
      companyId,
      actorUserId,
      'EMERGENCY_APPROVAL_RECORDED',
      'm07_emergency_approvals',
      rec.id,
      dto.emergency_reason,
      null,
      { category: rec.emergency_category, amount: rec.amount, transaction_ref: rec.transaction_ref },
    );
    return rec;
  }

  async reviewEmergencyApproval(
    companyId: string,
    emergencyId: string,
    reviewerUserId: string,
    dto: ReviewM07EmergencyApprovalDto,
  ) {
    const rec = await this.emergencyRepo.findOne({
      where: { id: emergencyId, company_id: companyId },
    });
    if (!rec) throw new NotFoundException('Emergency approval record not found');
    if (rec.authorized_by === reviewerUserId) {
      throw new ForbiddenException(
        'Segregation of Duties violation: post-event review must be completed by an independent reviewer',
      );
    }

    rec.post_review_status = dto.post_review_status;
    rec.reviewed_by = reviewerUserId;
    rec.reviewed_at = new Date();
    rec.review_notes = dto.review_notes;
    const saved = await this.emergencyRepo.save(rec);

    await this.logAudit(
      companyId,
      reviewerUserId,
      'EMERGENCY_APPROVAL_REVIEWED',
      'm07_emergency_approvals',
      saved.id,
      dto.review_notes,
      { post_review_status: 'PENDING_REVIEW' },
      { post_review_status: saved.post_review_status },
    );
    return saved;
  }
}
