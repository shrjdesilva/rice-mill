import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
import {
  PERMISSION_KEY,
  type RequiredPermission,
} from '../decorators/permission.decorator.js';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission = this.reflector.getAllAndOverride<RequiredPermission>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredPermission) return true;

    const user = context.switchToHttp().getRequest().user as
      | { userId?: string; companyId?: string }
      | undefined;
    if (!user?.userId || !user.companyId) {
      throw new UnauthorizedException('Authenticated user scope is missing');
    }

    /**
     * M06 Centralized Permission Resolution (Single Atomic Query):
     * 1. Explicit active DENY override ALWAYS wins (NOT EXISTS check).
     * 2. Active non-expired Role Grant (user_roles + role_permissions).
     * 3. Active non-expired Individual GRANT override (employee_permission_overrides).
     * 4. Active non-expired Permission Delegation (permission_delegations).
     * 5. Missing grant = Deny by default.
     */
    const grants = await this.dataSource.query(
      `SELECT 1 AS allowed
       FROM users u
       INNER JOIN permissions p
         ON p.module = ?
        AND p.action = ?
        AND p.status = 'active'
        AND p.deleted_at IS NULL
       WHERE u.id = ?
         AND u.company_id = ?
         AND u.is_active = 1
         AND u.deleted_at IS NULL
         AND NOT EXISTS (
           SELECT 1
           FROM employee_permission_overrides ov_deny
           WHERE ov_deny.company_id COLLATE utf8mb4_unicode_ci = u.company_id COLLATE utf8mb4_unicode_ci
             AND ov_deny.user_id COLLATE utf8mb4_unicode_ci = u.id COLLATE utf8mb4_unicode_ci
             AND ov_deny.permission_id COLLATE utf8mb4_unicode_ci = p.id COLLATE utf8mb4_unicode_ci
             AND ov_deny.effect = 'DENY'
             AND ov_deny.status = 'ACTIVE'
             AND (ov_deny.valid_from IS NULL OR ov_deny.valid_from <= CURRENT_TIMESTAMP)
             AND (ov_deny.valid_until IS NULL OR ov_deny.valid_until > CURRENT_TIMESTAMP)
         )
         AND (
           EXISTS (
             SELECT 1
             FROM user_roles ur
             INNER JOIN roles r
               ON r.id = ur.role_id
              AND r.company_id = u.company_id
              AND r.status = 'active'
              AND r.deleted_at IS NULL
             INNER JOIN role_permissions rp
               ON rp.role_id = r.id
              AND rp.permission_id = p.id
             WHERE ur.user_id = u.id
               AND ur.status IN ('active', 'temporary_delegated')
               AND ur.deleted_at IS NULL
               AND (ur.valid_from IS NULL OR ur.valid_from <= CURRENT_TIMESTAMP)
               AND (ur.valid_until IS NULL OR ur.valid_until > CURRENT_TIMESTAMP)
           )
           OR EXISTS (
             SELECT 1
             FROM employee_permission_overrides ov_grant
             WHERE ov_grant.company_id COLLATE utf8mb4_unicode_ci = u.company_id COLLATE utf8mb4_unicode_ci
               AND ov_grant.user_id COLLATE utf8mb4_unicode_ci = u.id COLLATE utf8mb4_unicode_ci
               AND ov_grant.permission_id COLLATE utf8mb4_unicode_ci = p.id COLLATE utf8mb4_unicode_ci
               AND ov_grant.effect = 'GRANT'
               AND ov_grant.status = 'ACTIVE'
               AND (ov_grant.valid_from IS NULL OR ov_grant.valid_from <= CURRENT_TIMESTAMP)
               AND (ov_grant.valid_until IS NULL OR ov_grant.valid_until > CURRENT_TIMESTAMP)
           )
           OR EXISTS (
             SELECT 1
             FROM permission_delegations pd
             WHERE pd.company_id COLLATE utf8mb4_unicode_ci = u.company_id COLLATE utf8mb4_unicode_ci
               AND pd.delegate_user_id COLLATE utf8mb4_unicode_ci = u.id COLLATE utf8mb4_unicode_ci
               AND pd.permission_id COLLATE utf8mb4_unicode_ci = p.id COLLATE utf8mb4_unicode_ci
               AND pd.status = 'ACTIVE'
               AND pd.start_at <= CURRENT_TIMESTAMP
               AND pd.expires_at > CURRENT_TIMESTAMP
           )
         )
       LIMIT 1`,
      [
        requiredPermission.module,
        requiredPermission.action,
        user.userId,
        user.companyId,
      ],
    );

    if (grants.length === 0) {
      throw new ForbiddenException('You do not have permission to access this resource');
    }

    return true;
  }
}
