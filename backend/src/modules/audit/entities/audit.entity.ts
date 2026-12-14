import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { UserEntity } from '../../auth/entities/user.entity.js';

@Entity('audit_logs')
export class AuditLogEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => UserEntity, (user) => user.audit_logs)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'varchar', length: 50 })
  action: string; // e.g., 'create', 'update', 'delete', 'approve', 'reject', 'post'

  @Column({ type: 'varchar', length: 100 })
  entity_type: string; // e.g., 'User', 'Role', 'Permission', 'PaddyPurchase'

  @Column({ type: 'uuid' })
  entity_id: string; // ID of the entity being audited

  @Column({ type: 'json', nullable: true })
  old_values: Record<string, any>; // Previous state of the record

  @Column({ type: 'json', nullable: true })
  new_values: Record<string, any>; // New state of the record

  @Column({ type: 'text', nullable: true })
  reason: string; // Reason for the change (from user input)

  @Column({ type: 'varchar', length: 255, nullable: true })
  source_device: string; // e.g., 'web', 'mobile', 'api'

  @Column({ type: 'varchar', length: 255, nullable: true })
  source_ip: string;

  @Column({ type: 'uuid', nullable: true })
  approval_id: string; // If this action required approval

  @Column({ type: 'varchar', length: 50, nullable: true })
  approval_status: string; // 'pending', 'approved', 'rejected'

  @Column({ type: 'timestamp', nullable: true })
  timestamp: Date;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>; // Additional context-specific data
}

@Entity('approval_workflows')
export class ApprovalWorkflowEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 50 })
  workflow_type: string; // e.g., 'credit_exception', 'stock_adjustment', 'purchase_order'

  @Column({ type: 'uuid' })
  entity_id: string; // ID of the entity awaiting approval

  @Column({ type: 'varchar', length: 100 })
  entity_type: string; // Type of entity being approved

  @Column({ type: 'uuid' })
  submitted_by: string; // User who submitted for approval

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'submitted_by' })
  submitted_by_user: UserEntity;

  @Column({ type: 'uuid', nullable: true })
  assigned_to: string; // User who must approve

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'assigned_to' })
  assigned_to_user: UserEntity;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: string; // 'pending', 'approved', 'rejected', 'escalated'

  @Column({ type: 'text', nullable: true })
  submission_reason: string;

  @Column({ type: 'text', nullable: true })
  approval_reason: string;

  @Column({ type: 'timestamp', nullable: true })
  submitted_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  rejected_at: Date;

  @Column({ type: 'varchar', length: 50, nullable: true })
  approval_level: string; // e.g., 'level_1', 'level_2', 'final'

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>; // Workflow-specific data
}

@Entity('api_audit_trails')
export class ApiAuditTrailEntity extends BaseEntity {
  @Column({ type: 'uuid', nullable: true })
  user_id: string;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'varchar', length: 10 })
  method: string; // HTTP method: GET, POST, PUT, DELETE, PATCH

  @Column({ type: 'varchar', length: 500 })
  endpoint: string;

  @Column({ type: 'integer' })
  status_code: number;

  @Column({ type: 'json', nullable: true })
  request_body: Record<string, any>;

  @Column({ type: 'json', nullable: true })
  response_body: Record<string, any>;

  @Column({ type: 'varchar', length: 50, nullable: true })
  error_code: string;

  @Column({ type: 'text', nullable: true })
  error_message: string;

  @Column({ type: 'integer', nullable: true })
  response_time_ms: number; // Response time in milliseconds

  @Column({ type: 'varchar', length: 50, nullable: true })
  source_device: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  source_ip: string;

  @Column({ type: 'timestamp' })
  timestamp: Date;
}
