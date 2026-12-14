import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM06EnterpriseRbac1767200000000 implements MigrationInterface {
  name = 'EnhanceM06EnterpriseRbac1767200000000';

  private async addColumnIfMissing(
    queryRunner: QueryRunner,
    table: string,
    column: string,
    definition: string,
  ): Promise<void> {
    const rows = await queryRunner.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, column],
    );
    if (!rows || rows.length === 0) {
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.addColumnIfMissing(queryRunner, 'roles', 'role_code', 'VARCHAR(40) NULL');
    await this.addColumnIfMissing(queryRunner, 'roles', 'category', "VARCHAR(50) NOT NULL DEFAULT 'OPERATIONAL'");
    await this.addColumnIfMissing(queryRunner, 'roles', 'department_name', 'VARCHAR(120) NULL');

    await queryRunner.query(`
      UPDATE roles
      SET role_code = COALESCE(role_code, CONCAT('ROL-', UPPER(LEFT(REPLACE(id, '-', ''), 6))))
      WHERE role_code IS NULL
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_permission_overrides (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        permission_id CHAR(36) NOT NULL,
        effect VARCHAR(16) NOT NULL,
        scope_type VARCHAR(40) NOT NULL DEFAULT 'COMPANY_WIDE',
        scope_id CHAR(36) NULL,
        reason TEXT NOT NULL,
        valid_from TIMESTAMP NULL,
        valid_until TIMESTAMP NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        requested_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_emp_ov_user (company_id, user_id, status),
        INDEX idx_emp_ov_perm (permission_id, effect)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_data_scopes (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        scope_type VARCHAR(40) NOT NULL,
        scope_entity_id CHAR(36) NULL,
        scope_label VARCHAR(150) NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        granted_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_emp_scope_user (company_id, user_id, is_active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS role_templates (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        template_code VARCHAR(40) NOT NULL,
        name VARCHAR(120) NOT NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'OPERATIONAL',
        description TEXT NULL,
        suggested_permissions_json JSON NOT NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_role_tpl_code (company_id, template_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS permission_delegations (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        delegator_user_id CHAR(36) NOT NULL,
        delegate_user_id CHAR(36) NOT NULL,
        permission_id CHAR(36) NOT NULL,
        scope_type VARCHAR(40) NOT NULL DEFAULT 'COMPANY_WIDE',
        scope_id CHAR(36) NULL,
        allow_onward_delegation TINYINT(1) NOT NULL DEFAULT 0,
        start_at TIMESTAMP NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        approved_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_perm_del_delegate (company_id, delegate_user_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS permission_conflicts (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        conflict_code VARCHAR(40) NOT NULL,
        name VARCHAR(150) NOT NULL,
        permission_a VARCHAR(100) NOT NULL,
        permission_b VARCHAR(100) NOT NULL,
        severity VARCHAR(20) NOT NULL DEFAULT 'HIGH',
        description TEXT NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_perm_conf_code (company_id, conflict_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS permission_audit_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        actor_user_id CHAR(36) NULL,
        target_user_id CHAR(36) NULL,
        event_type VARCHAR(50) NOT NULL,
        resource VARCHAR(150) NULL,
        details_json JSON NULL,
        reason TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_perm_audit_comp (company_id, created_at),
        INDEX idx_perm_audit_type (company_id, event_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS permission_audit_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS permission_conflicts`);
    await queryRunner.query(`DROP TABLE IF EXISTS permission_delegations`);
    await queryRunner.query(`DROP TABLE IF EXISTS role_templates`);
    await queryRunner.query(`DROP TABLE IF EXISTS employee_data_scopes`);
    await queryRunner.query(`DROP TABLE IF EXISTS employee_permission_overrides`);
  }
}
