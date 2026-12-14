import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM02MillBranchManagement1766800000000 implements MigrationInterface {
  name = 'EnhanceM02MillBranchManagement1766800000000';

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
    // Safe additive columns on mills
    await this.addColumnIfMissing(queryRunner, 'mills', 'mill_code', 'VARCHAR(32) NULL');
    await this.addColumnIfMissing(queryRunner, 'mills', 'mill_type', "VARCHAR(60) NOT NULL DEFAULT 'COMMERCIAL_MILL'");
    await this.addColumnIfMissing(queryRunner, 'mills', 'manager_name', 'VARCHAR(120) NULL');
    await this.addColumnIfMissing(queryRunner, 'mills', 'manager_employee_id', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'mills', 'submitted_by', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'mills', 'approved_by', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'mills', 'approved_at', 'TIMESTAMP NULL');

    await queryRunner.query(`
      UPDATE mills
      SET mill_code = COALESCE(mill_code, CONCAT('MIL-', UPPER(LEFT(REPLACE(id, '-', ''), 6))))
      WHERE mill_code IS NULL
    `);

    // Safe additive columns on branches
    await this.addColumnIfMissing(queryRunner, 'branches', 'company_id', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'branches', 'branch_code', 'VARCHAR(32) NULL');
    await this.addColumnIfMissing(queryRunner, 'branches', 'branch_type', "VARCHAR(60) NOT NULL DEFAULT 'SALES_BRANCH'");
    await this.addColumnIfMissing(queryRunner, 'branches', 'phone', 'VARCHAR(30) NULL');
    await this.addColumnIfMissing(queryRunner, 'branches', 'email', 'VARCHAR(150) NULL');
    await this.addColumnIfMissing(queryRunner, 'branches', 'manager_name', 'VARCHAR(120) NULL');
    await this.addColumnIfMissing(queryRunner, 'branches', 'submitted_by', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'branches', 'approved_by', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'branches', 'approved_at', 'TIMESTAMP NULL');

    await queryRunner.query(`
      UPDATE branches b
      LEFT JOIN mills m ON m.id = b.mill_id
      SET b.company_id = COALESCE(b.company_id, m.company_id),
          b.branch_code = COALESCE(b.branch_code, CONCAT('BRN-', UPPER(LEFT(REPLACE(b.id, '-', ''), 6))))
      WHERE b.company_id IS NULL OR b.branch_code IS NULL
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS mill_capacities (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        category VARCHAR(50) NOT NULL,
        capacity_value DECIMAL(14,2) NOT NULL,
        unit VARCHAR(20) NOT NULL DEFAULT 'MT',
        time_basis VARCHAR(30) NOT NULL DEFAULT 'PER_DAY',
        notes TEXT NULL,
        updated_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_mill_cap (company_id, mill_id, category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS mill_infrastructure (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        category VARCHAR(50) NOT NULL,
        name VARCHAR(150) NOT NULL,
        specification TEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'OPERATIONAL',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_mill_infra (company_id, mill_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS mill_operating_schedules (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        schedule_type VARCHAR(40) NOT NULL,
        name VARCHAR(120) NOT NULL,
        operating_days VARCHAR(100) NULL,
        start_time VARCHAR(16) NULL,
        end_time VARCHAR(16) NULL,
        effective_from DATE NULL,
        effective_to DATE NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_mill_sched (company_id, mill_id, schedule_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS mill_departments (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        department_code VARCHAR(40) NOT NULL,
        name VARCHAR(120) NOT NULL,
        head_name VARCHAR(120) NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_mill_dept_code (mill_id, department_code),
        INDEX idx_mill_dept (company_id, mill_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_location_assignments (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        employee_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NULL,
        branch_id CHAR(36) NULL,
        assignment_type VARCHAR(30) NOT NULL DEFAULT 'PRIMARY',
        start_date DATE NOT NULL,
        end_date DATE NULL,
        reporting_manager_name VARCHAR(120) NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        notes TEXT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_emp_loc_emp (company_id, employee_id, is_active),
        INDEX idx_emp_loc_mill (mill_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS mill_business_configs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        default_yield_benchmark_pct DECIMAL(5,2) NOT NULL DEFAULT 60.00,
        allow_customer_milling TINYINT(1) NOT NULL DEFAULT 1,
        allow_inter_mill_transfers TINYINT(1) NOT NULL DEFAULT 1,
        default_shift_hours DECIMAL(4,2) NOT NULL DEFAULT 8.00,
        notes TEXT NULL,
        updated_by CHAR(36) NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_mill_biz_cfg (mill_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS mill_status_history (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        previous_status VARCHAR(40) NULL,
        new_status VARCHAR(40) NOT NULL,
        reason TEXT NOT NULL,
        changed_by CHAR(36) NOT NULL,
        changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_mill_stat_hist (company_id, mill_id, changed_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS mill_shutdown_records (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        shutdown_type VARCHAR(40) NOT NULL,
        reason TEXT NOT NULL,
        start_date DATE NOT NULL,
        planned_reopen_date DATE NULL,
        actual_reopen_date DATE NULL,
        responsible_person VARCHAR(120) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
        approved_by CHAR(36) NULL,
        reopened_by CHAR(36) NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_mill_shut (company_id, mill_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS inter_mill_transfers (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        transfer_code VARCHAR(40) NOT NULL,
        transfer_type VARCHAR(30) NOT NULL,
        source_mill_id CHAR(36) NOT NULL,
        dest_mill_id CHAR(36) NULL,
        dest_branch_id CHAR(36) NULL,
        item_description VARCHAR(200) NOT NULL,
        ownership_type VARCHAR(30) NOT NULL DEFAULT 'COMPANY_OWNED',
        quantity_kg DECIMAL(12,2) NOT NULL,
        received_kg DECIMAL(12,2) NULL,
        discrepancy_kg DECIMAL(12,2) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        created_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        received_by CHAR(36) NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_inter_mill_trf (company_id, transfer_code),
        INDEX idx_inter_mill_src (company_id, source_mill_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS inter_mill_transfers`);
    await queryRunner.query(`DROP TABLE IF EXISTS mill_shutdown_records`);
    await queryRunner.query(`DROP TABLE IF EXISTS mill_status_history`);
    await queryRunner.query(`DROP TABLE IF EXISTS mill_business_configs`);
    await queryRunner.query(`DROP TABLE IF EXISTS employee_location_assignments`);
    await queryRunner.query(`DROP TABLE IF EXISTS mill_departments`);
    await queryRunner.query(`DROP TABLE IF EXISTS mill_operating_schedules`);
    await queryRunner.query(`DROP TABLE IF EXISTS mill_infrastructure`);
    await queryRunner.query(`DROP TABLE IF EXISTS mill_capacities`);
  }
}
