import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import { AuditLogEntity } from '../audit/entities/audit.entity.js';
import { UserEntity } from '../auth/entities/user.entity.js';
import { UserRoleEntity } from '../roles/entities/role.entity.js';
import {
  UserMillAccessEntity,
  UserMillAccessStatus,
} from './entities/user-mill-access.entity.js';

type DashboardIdentity = {
  userId: string;
  companyId: string;
};

type CountRow = { count: string | number };

function countValue(rows: CountRow[]): number {
  return Number(rows[0]?.count ?? 0);
}

function dateParts(date: Date, timeZone: string): Record<string, number> {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  );
}

function localMidnightAsUtcString(
  year: number,
  month: number,
  day: number,
  timeZone: string,
): string {
  const approximateUtc = Date.UTC(year, month - 1, day);
  const local = dateParts(new Date(approximateUtc), timeZone);
  const localAsUtc = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    local.hour,
    local.minute,
    local.second,
  );
  const utcDate = new Date(approximateUtc - (localAsUtc - approximateUtc));
  return utcDate.toISOString().slice(0, 19).replace('T', ' ');
}

@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  async getSystemOverview() {
    const [
      companies,
      mills,
      users,
      employees,
      roles,
      permissions,
      pendingApprovals,
      recentAuditEvents,
    ] = await Promise.all([
      this.dataSource.query(
        `SELECT COUNT(*) AS count,
                SUM(status = 'active') AS active
         FROM companies WHERE deleted_at IS NULL`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS count,
                SUM(status = 'active') AS active
         FROM mills WHERE deleted_at IS NULL`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS count,
                SUM(is_active = 1) AS active
         FROM users WHERE deleted_at IS NULL`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS count,
                SUM(status = 'active') AS active
         FROM employees WHERE deleted_at IS NULL`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS count,
                SUM(status = 'active') AS active
         FROM roles WHERE deleted_at IS NULL`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS count
         FROM permissions
         WHERE status = 'active' AND deleted_at IS NULL`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS count
         FROM approval_workflows
         WHERE status IN ('pending', 'escalated') AND deleted_at IS NULL`,
      ),
      this.dataSource.query(
        `SELECT a.id, a.action, a.entity_type, a.timestamp, u.email AS actor_email
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
         WHERE a.deleted_at IS NULL
         ORDER BY COALESCE(a.timestamp, a.created_at) DESC
         LIMIT 10`,
      ),
    ]);

    return {
      system: {
        companies: {
          total: Number(companies[0]?.count ?? 0),
          active: Number(companies[0]?.active ?? 0),
        },
        mills: {
          total: Number(mills[0]?.count ?? 0),
          active: Number(mills[0]?.active ?? 0),
        },
        users: {
          total: Number(users[0]?.count ?? 0),
          active: Number(users[0]?.active ?? 0),
        },
        employees: {
          total: Number(employees[0]?.count ?? 0),
          active: Number(employees[0]?.active ?? 0),
        },
        roles: {
          total: Number(roles[0]?.count ?? 0),
          active: Number(roles[0]?.active ?? 0),
        },
        activePermissions: countValue(permissions),
        pendingApprovals: countValue(pendingApprovals),
        database: 'connected',
      },
      recentAuditEvents,
      unavailableCapabilities: [
        { name: 'Procurement and sales', status: 'not_configured' },
        { name: 'Finance and accounting', status: 'not_configured' },
        { name: 'Backup and integration monitoring', status: 'not_configured' },
      ],
    };
  }

  async getOperationsOverview(identity: DashboardIdentity) {
    const mills = await this.dataSource.query(
      `SELECT m.id, m.name, m.status
       FROM user_mill_access uma
       INNER JOIN mills m ON m.id = uma.mill_id
       WHERE uma.user_id = ?
         AND uma.company_id = ?
         AND uma.status = 'active'
         AND uma.deleted_at IS NULL
         AND m.company_id = ?
         AND m.status = 'active'
         AND m.deleted_at IS NULL
       ORDER BY m.name`,
      [identity.userId, identity.companyId, identity.companyId],
    );

    if (mills.length === 0) {
      return {
        scopeConfigured: false,
        mills: [],
        metrics: null,
      };
    }

    const millIds = mills.map((mill: { id: string }) => mill.id);
    const placeholders = millIds.map(() => '?').join(', ');
    const parameters = [identity.companyId, ...millIds];
    const company = await this.dataSource.query(
      'SELECT timezone FROM companies WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [identity.companyId],
    );
    const timeZone = company[0]?.timezone || 'Asia/Colombo';
    const currentParts = dateParts(new Date(), timeZone);
    const dayStart = localMidnightAsUtcString(
      currentParts.year,
      currentParts.month,
      currentParts.day,
      timeZone,
    );
    const tomorrow = new Date(Date.UTC(currentParts.year, currentParts.month - 1, currentParts.day + 1));
    const tomorrowParts = dateParts(tomorrow, timeZone);
    const nextDayStart = localMidnightAsUtcString(
      tomorrowParts.year,
      tomorrowParts.month,
      tomorrowParts.day,
      timeZone,
    );
    const monthStart = localMidnightAsUtcString(
      currentParts.year,
      currentParts.month,
      1,
      timeZone,
    );

    const [paddy, finishedGoods, production, variances] = await Promise.all([
      this.dataSource.query(
        `SELECT
           COALESCE(SUM(CASE
             WHEN ownership_type = 'COMPANY_OWNED_PADDY'
              AND status NOT IN ('QUARANTINE', 'REJECTED', 'DEPLETED')
             THEN current_quantity_kg ELSE 0 END), 0) AS company_usable_kg,
           COALESCE(SUM(CASE
             WHEN ownership_type = 'CUSTOMER_OWNED_PADDY'
              AND status NOT IN ('QUARANTINE', 'REJECTED', 'DEPLETED')
             THEN current_quantity_kg ELSE 0 END), 0) AS customer_usable_kg,
           COALESCE(SUM(CASE
             WHEN status = 'QUARANTINE'
             THEN current_quantity_kg ELSE 0 END), 0) AS quarantine_kg,
           COALESCE(SUM(CASE
             WHEN status = 'REJECTED'
             THEN current_quantity_kg ELSE 0 END), 0) AS rejected_kg
         FROM paddy_lots
         WHERE company_id = ? AND mill_id IN (${placeholders})
           AND deleted_at IS NULL`,
        parameters,
      ),
      this.dataSource.query(
        `SELECT
           COALESCE(SUM(CASE
             WHEN ownership_type = 'COMPANY_OWNED_RICE'
              AND status = 'RELEASED'
             THEN current_quantity_kg ELSE 0 END), 0) AS company_released_kg,
           COALESCE(SUM(CASE
             WHEN ownership_type = 'CUSTOMER_OWNED_RICE'
              AND status = 'RELEASED'
             THEN current_quantity_kg ELSE 0 END), 0) AS customer_released_kg,
           COALESCE(SUM(CASE
             WHEN status = 'QUARANTINE'
             THEN current_quantity_kg ELSE 0 END), 0) AS quarantine_kg
         FROM finished_goods_lots
         WHERE company_id = ? AND mill_id IN (${placeholders})
           AND deleted_at IS NULL`,
        parameters,
      ),
      this.dataSource.query(
        `SELECT
           SUM(status IN ('PLANNED', 'IN_PROGRESS', 'HELD')) AS active_batches,
           COALESCE(SUM(CASE
             WHEN status = 'COMPLETED'
             THEN 1 ELSE 0 END), 0) AS completed_batches
         FROM production_batches
         WHERE company_id = ? AND mill_id IN (${placeholders})
           AND deleted_at IS NULL`,
        parameters,
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS count
         FROM production_variances v
         INNER JOIN production_batches b ON b.id = v.production_batch_id
         WHERE b.company_id = ? AND b.mill_id IN (${placeholders})
           AND v.status = 'PENDING_REVIEW'
           AND b.deleted_at IS NULL`,
        parameters,
      ),
    ]);
    const productionOutput = await this.dataSource.query(
      `SELECT
         COALESCE(SUM(CASE
           WHEN po.recorded_at >= ? AND po.recorded_at < ?
           THEN po.quantity_kg ELSE 0 END), 0) AS today_kg,
         COALESCE(SUM(CASE
           WHEN po.recorded_at >= ?
           THEN po.quantity_kg ELSE 0 END), 0) AS month_kg
       FROM production_outputs po
       INNER JOIN production_batches b ON b.id = po.production_batch_id
       WHERE b.company_id = ? AND b.mill_id IN (${placeholders})
         AND b.deleted_at IS NULL`,
      [dayStart, nextDayStart, monthStart, ...parameters],
    );

    return {
      scopeConfigured: true,
      mills,
      metrics: {
        paddyInventoryKg: {
          companyOwned: Number(paddy[0]?.company_usable_kg ?? 0),
          customerOwned: Number(paddy[0]?.customer_usable_kg ?? 0),
          quarantine: Number(paddy[0]?.quarantine_kg ?? 0),
          rejected: Number(paddy[0]?.rejected_kg ?? 0),
        },
        finishedGoodsKg: {
          companyOwnedReleased: Number(finishedGoods[0]?.company_released_kg ?? 0),
          customerOwnedReleased: Number(finishedGoods[0]?.customer_released_kg ?? 0),
          quarantine: Number(finishedGoods[0]?.quarantine_kg ?? 0),
        },
        production: {
          activeBatches: Number(production[0]?.active_batches ?? 0),
          completedBatches: Number(production[0]?.completed_batches ?? 0),
          outputTodayKg: Number(productionOutput[0]?.today_kg ?? 0),
          outputThisMonthKg: Number(productionOutput[0]?.month_kg ?? 0),
        },
        pendingVariances: countValue(variances),
      },
    };
  }

  async listUsers() {
    return this.dataSource.query(
      `SELECT u.id, u.email, u.is_active, u.company_id, c.name AS company_name
       FROM users u
       INNER JOIN companies c ON c.id = u.company_id
       WHERE u.deleted_at IS NULL AND c.deleted_at IS NULL
       ORDER BY c.name, u.email`,
    );
  }

  async listMills() {
    return this.dataSource.query(
      `SELECT m.id, m.name, m.company_id, m.status, c.name AS company_name
       FROM mills m
       INNER JOIN companies c ON c.id = m.company_id
       WHERE m.deleted_at IS NULL AND c.deleted_at IS NULL
       ORDER BY c.name, m.name`,
    );
  }

  async listRoles() {
    return this.dataSource.query(
      `SELECT r.id, r.name, r.description, r.status, r.company_id,
              c.name AS company_name
       FROM roles r
       INNER JOIN companies c ON c.id = r.company_id
       WHERE r.deleted_at IS NULL AND c.deleted_at IS NULL
       ORDER BY c.name, r.name`,
    );
  }

  async listMillAccess() {
    return this.dataSource.query(
      `SELECT uma.id, uma.user_id, u.email, uma.mill_id, m.name AS mill_name,
              uma.company_id, c.name AS company_name, uma.status,
              uma.granted_at, uma.revoked_at
       FROM user_mill_access uma
       INNER JOIN users u ON u.id = uma.user_id
       INNER JOIN mills m ON m.id = uma.mill_id
       INNER JOIN companies c ON c.id = uma.company_id
       WHERE uma.deleted_at IS NULL
       ORDER BY c.name, u.email, m.name`,
    );
  }

  async listUserRoles() {
    return this.dataSource.query(
      `SELECT ur.id, ur.user_id, u.email, ur.role_id, r.name AS role_name,
              ur.status, ur.valid_from, ur.valid_until, u.company_id,
              c.name AS company_name
       FROM user_roles ur
       INNER JOIN users u ON u.id = ur.user_id
       INNER JOIN roles r ON r.id = ur.role_id
       INNER JOIN companies c ON c.id = u.company_id
       WHERE ur.status IN ('active', 'temporary_delegated')
         AND ur.deleted_at IS NULL
         AND u.deleted_at IS NULL
         AND r.deleted_at IS NULL
       ORDER BY c.name, u.email, r.name`,
    );
  }

  async grantMillAccess(dto: { user_id: string; mill_id: string }, actorId: string) {
    return this.dataSource.transaction(async (manager) => {
      const users = await manager.query(
        `SELECT id, company_id FROM users
         WHERE id = ? AND is_active = 1 AND deleted_at IS NULL
         LIMIT 1`,
        [dto.user_id],
      );
      const mills = await manager.query(
        `SELECT id, company_id FROM mills
         WHERE id = ? AND status = 'active' AND deleted_at IS NULL
         LIMIT 1`,
        [dto.mill_id],
      );
      if (users.length === 0 || mills.length === 0) {
        throw new NotFoundException('User or mill was not found');
      }
      if (users[0].company_id !== mills[0].company_id) {
        throw new ConflictException('User and mill must belong to the same company');
      }

      const repository = manager.getRepository(UserMillAccessEntity);
      let access = await repository.findOne({
        where: { user_id: dto.user_id, mill_id: dto.mill_id },
      });
      if (access?.status === UserMillAccessStatus.ACTIVE) return access;

      const previousStatus = access?.status ?? null;
      if (!access) {
        access = repository.create({
          user_id: dto.user_id,
          mill_id: dto.mill_id,
          company_id: users[0].company_id,
          granted_by: actorId,
          status: UserMillAccessStatus.ACTIVE,
          granted_at: new Date(),
          revoked_at: null,
        });
      } else {
        access.status = UserMillAccessStatus.ACTIVE;
        access.granted_by = actorId;
        access.granted_at = new Date();
        access.revoked_at = null;
      }
      access = await repository.save(access);
      await this.writeAudit(manager, actorId, access.id, 'grant', {
        user_id: dto.user_id,
        mill_id: dto.mill_id,
        previous_status: previousStatus,
        status: access.status,
      });
      return access;
    });
  }

  async revokeMillAccess(accessId: string, actorId: string) {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(UserMillAccessEntity);
      const access = await repository.findOne({ where: { id: accessId } });
      if (!access) throw new NotFoundException('Mill access grant was not found');
      if (access.status === UserMillAccessStatus.REVOKED) return access;

      access.status = UserMillAccessStatus.REVOKED;
      access.revoked_at = new Date();
      const revoked = await repository.save(access);
      await this.writeAudit(manager, actorId, access.id, 'revoke', {
        user_id: access.user_id,
        mill_id: access.mill_id,
        status: access.status,
      });
      return revoked;
    });
  }

  async assignRole(
    dto: { user_id: string; role_id: string; valid_from?: string; valid_until?: string },
    actorId: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const rows = await manager.query(
        `SELECT u.id AS user_id, u.company_id AS user_company_id,
                r.id AS role_id, r.company_id AS role_company_id
         FROM users u CROSS JOIN roles r
         WHERE u.id = ? AND r.id = ?
           AND u.is_active = 1 AND r.status = 'active'
           AND u.deleted_at IS NULL AND r.deleted_at IS NULL
         LIMIT 1`,
        [dto.user_id, dto.role_id],
      );
      if (rows.length === 0) throw new NotFoundException('User or role was not found');
      if (rows[0].user_company_id !== rows[0].role_company_id) {
        throw new ConflictException('User and role must belong to the same company');
      }

      const repository = manager.getRepository(UserRoleEntity);
      let assignment = await repository.findOne({
        where: { user_id: dto.user_id, role_id: dto.role_id },
      });
      const previousStatus = assignment?.status ?? null;
      if (
        assignment?.status === 'active' &&
        (!assignment.valid_from || assignment.valid_from <= new Date()) &&
        (!assignment.valid_until || assignment.valid_until > new Date())
      ) {
        return assignment;
      }
      if (!assignment) {
        assignment = repository.create({
          user_id: dto.user_id,
          role_id: dto.role_id,
          valid_from: dto.valid_from ? new Date(dto.valid_from) : new Date(),
          valid_until: dto.valid_until ? new Date(dto.valid_until) : null,
          status: 'active',
        });
      } else {
        assignment.valid_from = dto.valid_from ? new Date(dto.valid_from) : new Date();
        assignment.valid_until = dto.valid_until ? new Date(dto.valid_until) : null;
        assignment.status = 'active';
      }
      assignment = await repository.save(assignment);
      await this.writeAudit(manager, actorId, assignment.id, 'assign_role', {
        user_id: dto.user_id,
        role_id: dto.role_id,
        previous_status: previousStatus,
        status: assignment.status,
      });
      return assignment;
    });
  }

  async revokeUserRole(assignmentId: string, actorId: string) {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(UserRoleEntity);
      const assignment = await repository.findOne({ where: { id: assignmentId } });
      if (!assignment) throw new NotFoundException('User role assignment was not found');
      if (assignment.status !== 'active' && assignment.status !== 'temporary_delegated') {
        return assignment;
      }

      const previousStatus = assignment.status;
      assignment.status = 'expired';
      assignment.valid_until = new Date();
      const revoked = await repository.save(assignment);
      await this.writeAudit(manager, actorId, assignment.id, 'revoke_role', {
        user_id: assignment.user_id,
        role_id: assignment.role_id,
        previous_status: previousStatus,
        status: assignment.status,
      });
      return revoked;
    });
  }

  async createAdminUser(
    dto: { email: string; password: string; company_id?: string },
    actorCompanyId: string,
    actorId: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(UserEntity);
      const email = dto.email.trim().toLowerCase();
      const existing = await userRepo.findOne({ where: { email } });
      if (existing) {
        throw new ConflictException(`User with email ${email} already exists`);
      }

      const passwordHash = await bcrypt.hash(dto.password, 10);
      const user = userRepo.create({
        id: randomUUID(),
        email,
        password_hash: passwordHash,
        company_id: dto.company_id || actorCompanyId,
        is_active: true,
      });
      const saved = await userRepo.save(user);
      await this.writeAudit(manager, actorId, saved.id, 'create_user', {
        email: saved.email,
        company_id: saved.company_id,
        is_active: saved.is_active,
      });
      return {
        id: saved.id,
        email: saved.email,
        company_id: saved.company_id,
        is_active: saved.is_active,
      };
    });
  }

  async updateUserStatus(userId: string, isActive: boolean, actorId: string) {
    if (userId === actorId && !isActive) {
      throw new BadRequestException('Administrators cannot deactivate their own active account');
    }

    return this.dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(UserEntity);
      const user = await userRepo.findOne({ where: { id: userId } });
      if (!user) {
        throw new NotFoundException('User account not found');
      }

      const previous = user.is_active;
      user.is_active = isActive;
      if (!isActive) {
        user.refresh_token_hash = null as any;
      }
      const updated = await userRepo.save(user);
      await this.writeAudit(manager, actorId, updated.id, isActive ? 'activate_user' : 'lock_user', {
        email: updated.email,
        previous_is_active: previous,
        is_active: updated.is_active,
      });
      return {
        id: updated.id,
        email: updated.email,
        is_active: updated.is_active,
      };
    });
  }

  async resetUserPassword(userId: string, newPassword: string, actorId: string) {
    return this.dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(UserEntity);
      const user = await userRepo.findOne({ where: { id: userId } });
      if (!user) throw new NotFoundException('User account not found');

      user.password_hash = await bcrypt.hash(newPassword, 10);
      user.refresh_token_hash = null as any;
      await userRepo.save(user);

      await this.writeAudit(manager, actorId, user.id, 'reset_user_password', {
        email: user.email,
        sessions_revoked: true,
      });

      return { id: user.id, email: user.email, password_reset: true };
    });
  }

  async revokeUserSessions(userId: string, actorId: string) {
    return this.dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(UserEntity);
      const user = await userRepo.findOne({ where: { id: userId } });
      if (!user) throw new NotFoundException('User account not found');

      user.refresh_token_hash = null as any;
      user.refresh_token_expires_at = null as any;
      await userRepo.save(user);

      await this.writeAudit(manager, actorId, user.id, 'revoke_user_sessions', {
        email: user.email,
      });

      return { id: user.id, email: user.email, sessions_revoked: true };
    });
  }

  async listLoginHistory(companyId: string) {
    return this.dataSource.query(
      `SELECT id, user_id, email, status, ip_address, failure_reason, created_at
       FROM user_login_history
       WHERE company_id = ? OR company_id IS NULL
       ORDER BY created_at DESC
       LIMIT 100`,
      [companyId],
    );
  }

  async listAccessReviews(companyId: string) {
    return this.dataSource.query(
      `SELECT r.id, r.review_code, r.target_user_id, u.email AS target_email,
              r.review_period, r.decision, r.notes, r.reviewed_by, r.reviewed_at
       FROM user_access_reviews r
       LEFT JOIN users u ON u.id = r.target_user_id
       WHERE r.company_id = ?
       ORDER BY r.reviewed_at DESC
       LIMIT 100`,
      [companyId],
    );
  }

  async createAccessReview(
    companyId: string,
    dto: { target_user_id: string; review_period: string; decision: string; notes?: string },
    reviewerId: string,
  ) {
    if (dto.target_user_id === reviewerId) {
      throw new ForbiddenException(
        'Segregation of duties violation: administrators cannot self-certify their own access review',
      );
    }

    const id = randomUUID();
    const countRows = await this.dataSource.query(
      `SELECT COUNT(*) AS cnt FROM user_access_reviews WHERE company_id = ?`,
      [companyId],
    );
    const nextNum = Number(countRows[0]?.cnt ?? 0) + 1;
    const reviewCode = `REV-${String(nextNum).padStart(5, '0')}`;

    await this.dataSource.query(
      `INSERT INTO user_access_reviews
       (id, company_id, review_code, target_user_id, review_period, decision, notes, reviewed_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, companyId, reviewCode, dto.target_user_id, dto.review_period, dto.decision, dto.notes || null, reviewerId],
    );

    return {
      id,
      review_code: reviewCode,
      target_user_id: dto.target_user_id,
      review_period: dto.review_period,
      decision: dto.decision,
      reviewed_by: reviewerId,
    };
  }

  private async writeAudit(
    manager: EntityManager,
    actorId: string,
    entityId: string,
    action: string,
    values: Record<string, unknown>,
  ) {
    const repository = manager.getRepository(AuditLogEntity);
    await repository.save(
      repository.create({
        id: randomUUID(),
        user_id: actorId,
        action,
        entity_type: action === 'assign_role' || action === 'revoke_role'
          ? 'UserRole'
          : 'UserMillAccess',
        entity_id: entityId,
        new_values: values,
        reason: 'System administrator access change',
        source_device: 'web',
        timestamp: new Date(),
      }),
    );
  }
}
