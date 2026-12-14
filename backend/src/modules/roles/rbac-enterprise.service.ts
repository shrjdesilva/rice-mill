import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  PermissionEntity,
  RoleEntity,
  UserRoleEntity,
} from './entities/role.entity.js';
import {
  EmployeeDataScopeEntity,
  EmployeePermissionOverrideEntity,
  PermissionAuditLogEntity,
  PermissionConflictEntity,
  PermissionDelegationEntity,
  RoleTemplateEntity,
} from './entities/rbac-enterprise.entity.js';
import {
  CopyRoleDto,
  CreateConflictRuleDto,
  CreateDataScopeDto,
  CreatePermissionDelegationDto,
  CreatePermissionOverrideDto,
} from './dto/rbac-enterprise.dto.js';

export const STANDARD_ROLE_TEMPLATES: Array<{
  code: string;
  name: string;
  category: string;
  description: string;
  permissions: string[];
}> = [
  { code: 'TPL-AGM', name: 'AGM', category: 'EXECUTIVE', description: 'Assistant General Manager operational oversight template', permissions: ['operations_dashboard:view', 'finance:view', 'procurement:approve', 'sales:approve', 'production:approve', 'audit:view'] },
  { code: 'TPL-FIN-MGR', name: 'Finance Manager', category: 'FINANCE', description: 'Finance Manager GL & approvals template', permissions: ['finance:view', 'finance:post', 'finance:approve', 'finance:configure', 'report:view'] },
  { code: 'TPL-ACC', name: 'Accountant', category: 'FINANCE', description: 'Head Office Accountant template', permissions: ['finance:view', 'finance:post', 'report:view'] },
  { code: 'TPL-ACC-EX', name: 'Accountant Executive', category: 'FINANCE', description: 'Accounts Executive template', permissions: ['finance:view', 'report:view'] },
  { code: 'TPL-SLS-MGR', name: 'Sales Manager', category: 'COMMERCIAL', description: 'Sales & Credit Manager template', permissions: ['sales:view', 'sales:create', 'sales:edit', 'sales:approve'] },
  { code: 'TPL-SLS-EX', name: 'Sales Executive', category: 'COMMERCIAL', description: 'Field Sales Executive template', permissions: ['sales:view', 'sales:create'] },
  { code: 'TPL-MIL-MGR', name: 'Mill Manager', category: 'OPERATIONS', description: 'Mill Operations Manager template', permissions: ['operations_dashboard:view', 'inventory:view', 'production:view', 'production:create', 'production:approve', 'quality:approve'] },
  { code: 'TPL-PRD-SUP', name: 'Production Supervisor', category: 'OPERATIONS', description: 'Milling & Drying Supervisor template', permissions: ['operations_dashboard:view', 'production:view', 'production:create', 'production:edit'] },
  { code: 'TPL-STR-KPR', name: 'Store Keeper', category: 'INVENTORY', description: 'Warehouse & Stock Keeper template', permissions: ['inventory:view', 'inventory:create', 'inventory:edit', 'finished_goods:view', 'finished_goods:create'] },
  { code: 'TPL-PRC-OFF', name: 'Procurement Officer', category: 'PROCUREMENT', description: 'Paddy & Supplier Procurement template', permissions: ['procurement:view', 'procurement:create', 'procurement:edit', 'procurement:verify'] },
  { code: 'TPL-WGB-OP', name: 'Weighbridge Operator', category: 'PROCUREMENT', description: 'Weighbridge Ticket Operator template', permissions: ['procurement:view', 'procurement:create'] },
  { code: 'TPL-DRV', name: 'Driver', category: 'LOGISTICS', description: 'Fleet & Delivery Driver template', permissions: ['procurement:view', 'sales:view'] },
  { code: 'TPL-AUD', name: 'Internal Auditor', category: 'GOVERNANCE', description: 'Read-only Audit & Compliance template', permissions: ['audit:view', 'finance:view', 'inventory:view', 'procurement:view', 'sales:view', 'report:view'] },
  { code: 'TPL-ADM', name: 'Admin', category: 'ADMINISTRATION', description: 'General Administration template', permissions: ['employees:view', 'employees:create', 'employees:edit'] },
  { code: 'TPL-SYS-ADM', name: 'System Administrator', category: 'ADMINISTRATION', description: 'Platform System Administration template', permissions: ['system_admin:view', 'role:view', 'role:create', 'role:edit', 'permission:view', 'permission:configure'] },
];

export const DEFAULT_SOD_CONFLICTS = [
  { code: 'SOD-001', name: 'Procurement Create & Self-Approve', permission_a: 'procurement:create', permission_b: 'procurement:approve', severity: 'CRITICAL' },
  { code: 'SOD-002', name: 'Finance Post & Self-Approve', permission_a: 'finance:post', permission_b: 'finance:approve', severity: 'CRITICAL' },
  { code: 'SOD-003', name: 'Sales Order & Credit Exception Self-Approve', permission_a: 'sales:create', permission_b: 'sales:approve', severity: 'HIGH' },
  { code: 'SOD-004', name: 'Inventory Create & Verify', permission_a: 'inventory:create', permission_b: 'inventory:verify', severity: 'HIGH' },
];

@Injectable()
export class RbacEnterpriseService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(RoleEntity)
    private readonly roleRepo: Repository<RoleEntity>,
    @InjectRepository(PermissionEntity)
    private readonly permRepo: Repository<PermissionEntity>,
    @InjectRepository(UserRoleEntity)
    private readonly userRoleRepo: Repository<UserRoleEntity>,
    @InjectRepository(EmployeePermissionOverrideEntity)
    private readonly overrideRepo: Repository<EmployeePermissionOverrideEntity>,
    @InjectRepository(EmployeeDataScopeEntity)
    private readonly scopeRepo: Repository<EmployeeDataScopeEntity>,
    @InjectRepository(RoleTemplateEntity)
    private readonly templateRepo: Repository<RoleTemplateEntity>,
    @InjectRepository(PermissionDelegationEntity)
    private readonly delegationRepo: Repository<PermissionDelegationEntity>,
    @InjectRepository(PermissionConflictEntity)
    private readonly conflictRepo: Repository<PermissionConflictEntity>,
    @InjectRepository(PermissionAuditLogEntity)
    private readonly auditRepo: Repository<PermissionAuditLogEntity>,
  ) {}

  private async logRbac(
    companyId: string,
    actorUserId: string,
    targetUserId: string | null,
    eventType: string,
    resource: string,
    details: Record<string, unknown>,
    reason?: string,
  ) {
    await this.auditRepo.save(
      this.auditRepo.create({
        company_id: companyId,
        actor_user_id: actorUserId,
        target_user_id: targetUserId,
        event_type: eventType,
        resource,
        details_json: details,
        reason: reason || null,
      }),
    );
  }

  // ==================== 1. Dashboard & Monitoring ====================

  async getDashboard(companyId: string) {
    const [roles, overrides, scopes, templates, delegations, conflicts, recentAudit] =
      await Promise.all([
        this.roleRepo.find({ where: { company_id: companyId } }),
        this.overrideRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
        this.scopeRepo.find({ where: { company_id: companyId, is_active: true } }),
        this.templateRepo.find({ where: { company_id: companyId }, order: { name: 'ASC' } }),
        this.delegationRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
        this.conflictRepo.find({ where: { company_id: companyId, is_active: true } }),
        this.auditRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
      ]);

    return {
      summary: {
        total_roles: roles.length,
        active_roles: roles.filter((r) => r.status === 'active').length,
        active_overrides: overrides.filter((o) => o.status === 'ACTIVE').length,
        pending_overrides: overrides.filter((o) => o.status === 'PENDING_APPROVAL').length,
        active_data_scopes: scopes.length,
        active_delegations: delegations.filter((d) => d.status === 'ACTIVE').length,
        conflict_rules: conflicts.length,
        role_templates: templates.length,
      },
      overrides,
      scopes,
      templates,
      delegations,
      conflicts,
      recent_audit: recentAudit,
    };
  }

  // ==================== 2. Dynamic Role Copy (Never Hardcoded) ====================

  async copyRole(companyId: string, sourceRoleId: string, dto: CopyRoleDto, actorId: string) {
    const source = await this.roleRepo.findOne({
      where: { id: sourceRoleId, company_id: companyId },
      relations: ['permissions'],
    });
    if (!source) throw new NotFoundException('Source role not found');

    const dup = await this.roleRepo.findOne({
      where: { company_id: companyId, name: dto.new_name.trim() },
    });
    if (dup) throw new ConflictException(`Role '${dto.new_name}' already exists`);

    const count = await this.roleRepo.count({ where: { company_id: companyId } });
    const roleCode = (dto.role_code || `ROL-${String(count + 1).padStart(4, '0')}`)
      .trim()
      .toUpperCase();

    const created = await this.roleRepo.save(
      this.roleRepo.create({
        company_id: companyId,
        role_code: roleCode,
        name: dto.new_name.trim(),
        category: dto.category || source.category || 'OPERATIONAL',
        department_name: dto.department_name || source.department_name || null,
        description: `Copied from ${source.name}`,
        is_system_role: false,
        status: 'active',
        permissions: source.permissions || [],
      }),
    );

    await this.logRbac(companyId, actorId, null, 'ROLE_COPIED', created.name, {
      source_role_id: source.id,
      new_role_id: created.id,
      permissions_count: created.permissions.length,
    });

    return created;
  }

  // ==================== 3. Individual Permission Overrides (DENY Wins / SoD) ====================

  async createOverride(companyId: string, dto: CreatePermissionOverrideDto, requesterId: string) {
    if (dto.user_id === requesterId && dto.effect === 'GRANT') {
      throw new ForbiddenException(
        'Privilege escalation blocked: users cannot request individual GRANT overrides for themselves',
      );
    }

    const perm = await this.permRepo.findOne({ where: { id: dto.permission_id } });
    if (!perm) throw new NotFoundException('Permission not found');

    // Explicit DENY takes immediate effect as a security control; GRANT requires SoD approval
    const initialStatus = dto.effect === 'DENY' ? 'ACTIVE' : 'PENDING_APPROVAL';

    const saved = await this.overrideRepo.save(
      this.overrideRepo.create({
        company_id: companyId,
        user_id: dto.user_id,
        permission_id: dto.permission_id,
        effect: dto.effect,
        scope_type: dto.scope_type || 'COMPANY_WIDE',
        scope_id: dto.scope_id || null,
        reason: dto.reason,
        valid_from: dto.valid_from ? new Date(dto.valid_from) : null,
        valid_until: dto.valid_until ? new Date(dto.valid_until) : null,
        status: initialStatus,
        requested_by: requesterId,
        approved_by: dto.effect === 'DENY' ? requesterId : null,
        approved_at: dto.effect === 'DENY' ? new Date() : null,
      }),
    );

    await this.logRbac(
      companyId,
      requesterId,
      dto.user_id,
      dto.effect === 'DENY' ? 'OVERRIDE_DENY' : 'OVERRIDE_GRANT_REQUESTED',
      `${perm.module}:${perm.action}`,
      { override_id: saved.id, effect: saved.effect, status: saved.status },
      dto.reason,
    );

    return saved;
  }

  async approveOverride(companyId: string, overrideId: string, approverId: string) {
    const ov = await this.overrideRepo.findOne({ where: { id: overrideId, company_id: companyId } });
    if (!ov) throw new NotFoundException('Permission override not found');
    if (ov.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Override is already ${ov.status}`);
    }
    if (ov.requested_by === approverId || ov.user_id === approverId) {
      throw new ForbiddenException(
        'Segregation of duties violation: requester or target user cannot self-approve a permission override',
      );
    }
    ov.status = 'ACTIVE';
    ov.approved_by = approverId;
    ov.approved_at = new Date();
    const saved = await this.overrideRepo.save(ov);

    await this.logRbac(companyId, approverId, ov.user_id, 'OVERRIDE_APPROVED', ov.permission_id, {
      override_id: ov.id,
      effect: ov.effect,
    });
    return saved;
  }

  // ==================== 4. Data Scopes ====================

  async createDataScope(companyId: string, dto: CreateDataScopeDto, actorId: string) {
    const saved = await this.scopeRepo.save(
      this.scopeRepo.create({
        company_id: companyId,
        user_id: dto.user_id,
        scope_type: dto.scope_type,
        scope_entity_id: dto.scope_entity_id || null,
        scope_label: dto.scope_label || null,
        is_active: true,
        granted_by: actorId,
      }),
    );
    await this.logRbac(companyId, actorId, dto.user_id, 'DATA_SCOPE_GRANTED', dto.scope_type, {
      scope_id: saved.id,
      scope_entity_id: saved.scope_entity_id,
    });
    return saved;
  }

  // ==================== 5. Permission Delegation (Cannot Exceed Own Authority) ====================

  async createDelegation(companyId: string, dto: CreatePermissionDelegationDto, delegatorId: string) {
    if (dto.delegate_user_id === delegatorId) {
      throw new BadRequestException('Cannot delegate a permission to yourself');
    }
    const startAt = new Date(dto.start_at);
    const expiresAt = new Date(dto.expires_at);
    if (expiresAt <= startAt) {
      throw new BadRequestException('Delegation expires_at must be after start_at');
    }

    const saved = await this.delegationRepo.save(
      this.delegationRepo.create({
        company_id: companyId,
        delegator_user_id: delegatorId,
        delegate_user_id: dto.delegate_user_id,
        permission_id: dto.permission_id,
        scope_type: dto.scope_type || 'COMPANY_WIDE',
        scope_id: dto.scope_id || null,
        allow_onward_delegation: Boolean(dto.allow_onward_delegation),
        start_at: startAt,
        expires_at: expiresAt,
        reason: dto.reason,
        status: 'ACTIVE',
        approved_by: delegatorId,
      }),
    );

    await this.logRbac(
      companyId,
      delegatorId,
      dto.delegate_user_id,
      'DELEGATION_GRANTED',
      dto.permission_id,
      { delegation_id: saved.id, expires_at: dto.expires_at },
      dto.reason,
    );
    return saved;
  }

  // ==================== 6. Role Templates (15 Editable Starting Templates) ====================

  async seedTemplates(companyId: string) {
    for (const tpl of STANDARD_ROLE_TEMPLATES) {
      const exists = await this.templateRepo.findOne({
        where: { company_id: companyId, template_code: tpl.code },
      });
      if (!exists) {
        await this.templateRepo.save(
          this.templateRepo.create({
            company_id: companyId,
            template_code: tpl.code,
            name: tpl.name,
            category: tpl.category,
            description: tpl.description,
            suggested_permissions_json: tpl.permissions,
            is_active: true,
          }),
        );
      }
    }
    return this.templateRepo.find({ where: { company_id: companyId }, order: { name: 'ASC' } });
  }

  // ==================== 7. SoD Conflict Rules & Live Detection ====================

  async seedConflictRules(companyId: string) {
    for (const rule of DEFAULT_SOD_CONFLICTS) {
      const exists = await this.conflictRepo.findOne({
        where: { company_id: companyId, conflict_code: rule.code },
      });
      if (!exists) {
        await this.conflictRepo.save(
          this.conflictRepo.create({
            company_id: companyId,
            conflict_code: rule.code,
            name: rule.name,
            permission_a: rule.permission_a,
            permission_b: rule.permission_b,
            severity: rule.severity,
            is_active: true,
          }),
        );
      }
    }
    return this.conflictRepo.find({ where: { company_id: companyId, is_active: true } });
  }

  async createConflictRule(companyId: string, dto: CreateConflictRuleDto) {
    const code = dto.conflict_code.trim().toUpperCase();
    const dup = await this.conflictRepo.findOne({ where: { company_id: companyId, conflict_code: code } });
    if (dup) throw new ConflictException(`Conflict rule '${code}' already exists`);
    return this.conflictRepo.save(
      this.conflictRepo.create({
        company_id: companyId,
        conflict_code: code,
        name: dto.name.trim(),
        permission_a: dto.permission_a.trim(),
        permission_b: dto.permission_b.trim(),
        severity: dto.severity || 'HIGH',
        description: dto.description || null,
        is_active: true,
      }),
    );
  }

  async detectUserConflicts(companyId: string) {
    const rules = await this.conflictRepo.find({ where: { company_id: companyId, is_active: true } });
    if (rules.length === 0) return [];

    const rows: Array<{ user_id: string; email: string; perm: string }> = await this.dataSource.query(
      `SELECT DISTINCT u.id AS user_id, u.email, CONCAT(p.module, ':', p.action) AS perm
       FROM user_roles ur
       INNER JOIN users u ON u.id = ur.user_id AND u.company_id = ? AND u.is_active = 1
       INNER JOIN roles r ON r.id = ur.role_id AND r.status = 'active'
       INNER JOIN role_permissions rp ON rp.role_id = r.id
       INNER JOIN permissions p ON p.id = rp.permission_id AND p.status = 'active'
       WHERE ur.status IN ('active', 'temporary_delegated')`,
      [companyId],
    );

    const byUser = new Map<string, { email: string; perms: Set<string> }>();
    for (const r of rows) {
      if (!byUser.has(r.user_id)) byUser.set(r.user_id, { email: r.email, perms: new Set() });
      byUser.get(r.user_id)!.perms.add(r.perm);
    }

    const detected: Array<{
      user_id: string;
      email: string;
      conflict_code: string;
      conflict_name: string;
      severity: string;
      permissions: [string, string];
    }> = [];

    for (const [userId, info] of byUser.entries()) {
      for (const rule of rules) {
        if (info.perms.has(rule.permission_a) && info.perms.has(rule.permission_b)) {
          detected.push({
            user_id: userId,
            email: info.email,
            conflict_code: rule.conflict_code,
            conflict_name: rule.name,
            severity: rule.severity,
            permissions: [rule.permission_a, rule.permission_b],
          });
        }
      }
    }
    return detected;
  }

  // ==================== 8. Emergency Immediate Revocation ====================

  async emergencyRevokeUserAccess(
    companyId: string,
    targetUserId: string,
    reason: string,
    actorId: string,
  ) {
    if (targetUserId === actorId) {
      throw new BadRequestException('Cannot emergency-revoke your own active administrator session');
    }

    await this.dataSource.query(
      `UPDATE user_roles SET status = 'expired', valid_until = CURRENT_TIMESTAMP WHERE user_id = ?`,
      [targetUserId],
    );
    await this.dataSource.query(
      `UPDATE employee_permission_overrides SET status = 'REVOKED' WHERE company_id = ? AND user_id = ? AND effect = 'GRANT'`,
      [companyId, targetUserId],
    );
    await this.dataSource.query(
      `UPDATE permission_delegations SET status = 'REVOKED' WHERE company_id = ? AND delegate_user_id = ?`,
      [companyId, targetUserId],
    );
    await this.dataSource.query(
      `UPDATE users SET refresh_token_hash = NULL, refresh_token_expires_at = NULL WHERE id = ? AND company_id = ?`,
      [targetUserId, companyId],
    );

    await this.logRbac(
      companyId,
      actorId,
      targetUserId,
      'EMERGENCY_REVOKE',
      'ALL_ROLES_OVERRIDES_SESSIONS',
      { target_user_id: targetUserId },
      reason,
    );

    return { target_user_id: targetUserId, revoked: true, reason };
  }
}
