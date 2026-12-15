import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m07_authority_profiles')
export class M07AuthorityProfileEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  authority_code: string;

  @Column({ type: 'uuid', nullable: true })
  employee_id: string | null;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  branch_id: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  department_name: string | null;

  @Column({ type: 'varchar', length: 60 })
  transaction_category: string;

  @Column({ type: 'varchar', length: 80 })
  transaction_type: string;

  @Column({ type: 'varchar', length: 10, default: 'LKR' })
  currency: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  min_amount: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  max_amount: string;

  @Column({ type: 'decimal', precision: 18, scale: 3, nullable: true })
  max_quantity: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  daily_limit: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  monthly_limit: string | null;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  effective_from: Date;

  @Column({ type: 'timestamp', nullable: true })
  effective_until: Date | null;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'uuid' })
  approved_by: string;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m07_workflow_definitions')
export class M07WorkflowDefinitionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  workflow_code: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  module_code: string;

  @Column({ type: 'varchar', length: 80 })
  transaction_type: string;

  @Column({ type: 'int', default: 1 })
  version_no: number;

  @Column({ type: 'varchar', length: 30, default: 'SEQUENTIAL' })
  routing_mode: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  min_amount: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  max_amount: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 3, nullable: true })
  min_quantity: string | null;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  department_name: string | null;

  @Column({ type: 'int', default: 24 })
  timeout_hours: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  escalation_role: string | null;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m07_workflow_steps')
export class M07WorkflowStepEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workflow_id: string;

  @Column({ type: 'int' })
  step_order: number;

  @Column({ type: 'varchar', length: 120 })
  stage_name: string;

  @Column({ type: 'varchar', length: 40, default: 'ROLE' })
  approver_type: string;

  @Column({ type: 'varchar', length: 120 })
  approver_ref: string;

  @Column({ type: 'int', default: 1 })
  min_approvers: number;

  @Column({ type: 'json', nullable: true })
  required_documents_json: string[] | null;

  @Column({ type: 'int', default: 24 })
  timeout_hours: number;

  @Column({ type: 'boolean', default: true })
  can_delegate: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m07_approval_requests')
export class M07ApprovalRequestEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  request_no: string;

  @Column({ type: 'uuid', nullable: true })
  workflow_id: string | null;

  @Column({ type: 'int', default: 1 })
  workflow_version_no: number;

  @Column({ type: 'json', nullable: true })
  workflow_snapshot_json: Record<string, any> | null;

  @Column({ type: 'varchar', length: 20 })
  module_code: string;

  @Column({ type: 'varchar', length: 80 })
  transaction_type: string;

  @Column({ type: 'varchar', length: 80 })
  entity_type: string;

  @Column({ type: 'varchar', length: 80 })
  entity_id: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  commitment_ref: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  idempotency_key: string | null;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  department_name: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  amount: string;

  @Column({ type: 'decimal', precision: 18, scale: 3, nullable: true })
  quantity: string | null;

  @Column({ type: 'varchar', length: 10, default: 'LKR' })
  currency: string;

  @Column({ type: 'int', default: 1 })
  current_stage: number;

  @Column({ type: 'int', default: 1 })
  total_stages: number;

  @Column({ type: 'varchar', length: 30, default: 'PENDING' })
  status: string;

  @Column({ type: 'uuid' })
  submitted_by_user_id: string;

  @Column({ type: 'uuid', nullable: true })
  submitted_by_employee_id: string | null;

  @Column({ type: 'text' })
  submission_reason: string;

  @Column({ type: 'boolean', default: false })
  is_emergency: boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  submitted_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  completed_at: Date | null;

  @Column({ type: 'uuid', nullable: true })
  posted_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  posted_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m07_approval_decisions')
export class M07ApprovalDecisionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  request_id: string;

  @Column({ type: 'int', default: 1 })
  stage_no: number;

  @Column({ type: 'varchar', length: 40 })
  action: string;

  @Column({ type: 'uuid' })
  approver_user_id: string;

  @Column({ type: 'uuid', nullable: true })
  approver_employee_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  authority_profile_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  delegation_id: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 2, nullable: true })
  limit_checked_amount: string | null;

  @Column({ type: 'varchar', length: 30 })
  previous_status: string;

  @Column({ type: 'varchar', length: 30 })
  new_status: string;

  @Column({ type: 'text' })
  comment: string;

  @CreateDateColumn({ type: 'timestamp' })
  decided_at: Date;
}

@Entity('m07_authority_delegations')
export class M07AuthorityDelegationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  delegator_user_id: string;

  @Column({ type: 'uuid', nullable: true })
  delegator_employee_id: string | null;

  @Column({ type: 'uuid' })
  delegate_user_id: string;

  @Column({ type: 'uuid', nullable: true })
  delegate_employee_id: string | null;

  @Column({ type: 'uuid' })
  authority_profile_id: string;

  @Column({ type: 'varchar', length: 60 })
  transaction_category: string;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  branch_id: string | null;

  @Column({ type: 'boolean', default: false })
  allow_onward_delegation: boolean;

  @Column({ type: 'timestamp' })
  start_at: Date;

  @Column({ type: 'timestamp' })
  expires_at: Date;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  status: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m07_emergency_approvals')
export class M07EmergencyApprovalEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid', nullable: true })
  request_id: string | null;

  @Column({ type: 'varchar', length: 60 })
  emergency_category: string;

  @Column({ type: 'varchar', length: 80 })
  transaction_ref: string;

  @Column({ type: 'text' })
  emergency_reason: string;

  @Column({ type: 'text', nullable: true })
  evidence_note: string | null;

  @Column({ type: 'uuid' })
  authorized_by: string;

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  amount: string;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_REVIEW' })
  post_review_status: string;

  @Column({ type: 'uuid', nullable: true })
  reviewed_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  reviewed_at: Date | null;

  @Column({ type: 'text', nullable: true })
  review_notes: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m07_approval_audit_logs')
export class M07ApprovalAuditLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  actor_user_id: string;

  @Column({ type: 'varchar', length: 80 })
  action: string;

  @Column({ type: 'varchar', length: 60 })
  target_type: string;

  @Column({ type: 'varchar', length: 80 })
  target_id: string;

  @Column({ type: 'json', nullable: true })
  previous_state_json: Record<string, any> | null;

  @Column({ type: 'json', nullable: true })
  new_state_json: Record<string, any> | null;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
