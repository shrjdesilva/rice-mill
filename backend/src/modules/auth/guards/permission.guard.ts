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

    const grants = await this.dataSource.query(
      `SELECT 1 AS allowed
       FROM user_roles ur
       INNER JOIN users u
         ON u.id = ur.user_id
        AND u.company_id = ?
         AND u.is_active = 1
        AND u.deleted_at IS NULL
       INNER JOIN roles r
         ON r.id = ur.role_id
        AND r.company_id = u.company_id
        AND r.status = 'active'
        AND r.deleted_at IS NULL
       INNER JOIN role_permissions rp ON rp.role_id = r.id
       INNER JOIN permissions p
         ON p.id = rp.permission_id
        AND p.module = ?
        AND p.action = ?
        AND p.status = 'active'
        AND p.deleted_at IS NULL
       WHERE ur.user_id = ?
         AND ur.status IN ('active', 'temporary_delegated')
        AND ur.deleted_at IS NULL
         AND (ur.valid_from IS NULL OR ur.valid_from <= CURRENT_TIMESTAMP)
         AND (ur.valid_until IS NULL OR ur.valid_until > CURRENT_TIMESTAMP)
       LIMIT 1`,
      [
        user.companyId,
        requiredPermission.module,
        requiredPermission.action,
        user.userId,
      ],
    );

    if (grants.length === 0) {
      throw new ForbiddenException('You do not have permission to access this resource');
    }

    return true;
  }
}
