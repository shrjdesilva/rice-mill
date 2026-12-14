import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('employee_permission_overrides')
export class EmployeePermissionOverrideEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  user_id: string;

  @Column({ type: 'char', length: 36 })
  permission_id: string;

  @Column({ type: 'varchar', length: 16 })
  effect: string; // GRANT | DENY

  @Column({ type: 'varchar', length: 40, default: 'COMPANY_WIDE' })
  scope_type: string;

  @Column({ type: 'char', length: 36, nullable: true })
  scope_id: string | null;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'timestamp', nullable: true })
  valid_from: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  valid_until: Date | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  status: string; // PENDING_APPROVAL | ACTIVE | REVOKED | EXPIRED

  @Column({ type: 'char', length: 36 })
  requested_by: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('employee_data_scopes')
export class EmployeeDataScopeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  user_id: string;

  @Column({ type: 'varchar', length: 40 })
  scope_type: string; // COMPANY_WIDE, SELECTED_MILL, SELECTED_BRANCH, SELECTED_WAREHOUSE, ASSIGNED_TERRITORY, OWN_RECORDS

  @Column({ type: 'char', length: 36, nullable: true })
  scope_entity_id: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  scope_label: string | null;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @Column({ type: 'char', length: 36 })
  granted_by: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('role_templates')
export class RoleTemplateEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  template_code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 50, default: 'OPERATIONAL' })
  category: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'json' })
  suggested_permissions_json: string[];

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('permission_delegations')
export class PermissionDelegationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  delegator_user_id: string;

  @Column({ type: 'char', length: 36 })
  delegate_user_id: string;

  @Column({ type: 'char', length: 36 })
  permission_id: string;

  @Column({ type: 'varchar', length: 40, default: 'COMPANY_WIDE' })
  scope_type: string;

  @Column({ type: 'char', length: 36, nullable: true })
  scope_id: string | null;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  allow_onward_delegation: boolean;

  @Column({ type: 'timestamp' })
  start_at: Date;

  @Column({ type: 'timestamp' })
  expires_at: Date;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('permission_conflicts')
export class PermissionConflictEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  conflict_code: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 100 })
  permission_a: string; // module:action

  @Column({ type: 'varchar', length: 100 })
  permission_b: string; // module:action

  @Column({ type: 'varchar', length: 20, default: 'HIGH' })
  severity: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('permission_audit_logs')
export class PermissionAuditLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  actor_user_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  target_user_id: string | null;

  @Column({ type: 'varchar', length: 50 })
  event_type: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  resource: string | null;

  @Column({ type: 'json', nullable: true })
  details_json: Record<string, unknown> | null;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @CreateDateColumn()
  created_at: Date;
}
