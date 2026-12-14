import { Entity, Column, ManyToOne, JoinColumn, OneToMany, ManyToMany, JoinTable, Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { CompanyEntity } from '../../company/entities/company.entity.js';
import { UserEntity } from '../../auth/entities/user.entity.js';

@Entity('permissions')
export class PermissionEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 50 })
  module: string; // e.g., 'procurement', 'inventory', 'sales'

  @Column({ type: 'varchar', length: 50 })
  action: string; // e.g., 'view', 'create', 'edit', 'delete', 'approve', 'post'

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string;
}

@Entity('roles')
export class RoleEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 40, nullable: true })
  role_code: string | null;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 50, default: 'OPERATIONAL' })
  category: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  department_name: string | null;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @ManyToOne(() => CompanyEntity)
  @JoinColumn({ name: 'company_id' })
  company: CompanyEntity;

  @Column({ type: 'boolean', default: false })
  is_system_role: boolean; // System roles like AGM, Accountant cannot be deleted

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string; // active, inactive, archived

  @ManyToMany(() => PermissionEntity, { eager: true })
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
  })
  permissions: PermissionEntity[];

  @OneToMany(() => UserRoleEntity, (ur) => ur.role)
  user_roles: UserRoleEntity[];

  @OneToMany(() => ApprovalAuthorityEntity, (aa) => aa.role)
  approval_authorities: ApprovalAuthorityEntity[];
}

@Entity('user_roles')
export class UserRoleEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => UserEntity, (user) => user.user_roles)
  @JoinColumn({ name: 'user_id' })
  user: Relation<UserEntity>;

  @Column({ type: 'uuid' })
  role_id: string;

  @ManyToOne(() => RoleEntity, (role) => role.user_roles)
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity;

  @Column({ type: 'timestamp', nullable: true })
  valid_from: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  valid_until: Date | null;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string; // active, temporary_delegated, expired

  @Column({ type: 'uuid', nullable: true })
  delegated_by: string | null; // User who delegated this role

  @Column({ type: 'text', nullable: true })
  delegation_reason: string;
}

@Entity('approval_authorities')
export class ApprovalAuthorityEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  role_id: string;

  @ManyToOne(() => RoleEntity, (role) => role.approval_authorities)
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity;

  @Column({ type: 'varchar', length: 50 })
  approval_type: string; // e.g., 'credit_exception', 'purchase_order', 'stock_adjustment'

  @Column({ type: 'varchar', length: 50 })
  scope_type: string; // 'global', 'company', 'mill', 'territory'

  @Column({ type: 'uuid', nullable: true })
  scope_id: string; // company_id, mill_id, territory_id if scope_type is specific

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  amount_limit: number; // Maximum approval amount

  @Column({ type: 'integer', nullable: true })
  quantity_limit: number; // Maximum quantity in units

  @Column({ type: 'boolean', default: true })
  can_delegate: boolean;

  @Column({ type: 'boolean', default: false })
  requires_mfa: boolean; // Additional security for high-risk approvals

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string;
}
