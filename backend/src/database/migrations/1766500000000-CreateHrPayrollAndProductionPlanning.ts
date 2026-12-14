import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateHrPayrollAndProductionPlanning1766500000000 implements MigrationInterface {
  name = 'CreateHrPayrollAndProductionPlanning1766500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_attendance (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NULL,
        employee_id CHAR(36) NOT NULL,
        attendance_date DATE NOT NULL,
        shift_name VARCHAR(50) NOT NULL DEFAULT 'DAY_SHIFT',
        status VARCHAR(20) NOT NULL DEFAULT 'PRESENT',
        clock_in_time VARCHAR(16) NULL,
        clock_out_time VARCHAR(16) NULL,
        regular_hours DECIMAL(6,2) NOT NULL DEFAULT 8.00,
        overtime_hours DECIMAL(6,2) NOT NULL DEFAULT 0.00,
        notes TEXT NULL,
        recorded_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_att_company_date (company_id, attendance_date),
        INDEX idx_att_employee (employee_id, attendance_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_leave_requests (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        employee_id CHAR(36) NOT NULL,
        leave_type VARCHAR(30) NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        days_requested DECIMAL(5,2) NOT NULL,
        reason TEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        submitted_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_leave_company_status (company_id, status),
        INDEX idx_leave_employee (employee_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS payroll_runs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NULL,
        payroll_code VARCHAR(40) NOT NULL,
        pay_period VARCHAR(16) NOT NULL,
        employee_id CHAR(36) NOT NULL,
        basic_salary_lkr DECIMAL(14,2) NOT NULL,
        overtime_pay_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        allowances_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        advance_deduction_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        loan_deduction_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        other_deductions_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        net_pay_lkr DECIMAL(14,2) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        submitted_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        paid_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_payroll_code (company_id, payroll_code),
        INDEX idx_payroll_period (company_id, pay_period),
        INDEX idx_payroll_employee (employee_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS production_schedules (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        schedule_code VARCHAR(40) NOT NULL,
        schedule_date DATE NOT NULL,
        shift_name VARCHAR(50) NOT NULL DEFAULT 'DAY_SHIFT',
        paddy_variety VARCHAR(100) NOT NULL,
        planned_input_kg DECIMAL(14,2) NOT NULL,
        benchmark_yield_percent DECIMAL(5,2) NOT NULL DEFAULT 60.00,
        planned_output_kg DECIMAL(14,2) NOT NULL,
        actual_output_kg DECIMAL(14,2) NULL,
        variance_kg DECIMAL(14,2) NULL,
        machine_id CHAR(36) NULL,
        priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
        status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
        notes TEXT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_schedule_code (company_id, schedule_code),
        INDEX idx_schedule_mill_date (mill_id, schedule_date),
        INDEX idx_schedule_status (company_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS production_schedules`);
    await queryRunner.query(`DROP TABLE IF EXISTS payroll_runs`);
    await queryRunner.query(`DROP TABLE IF EXISTS employee_leave_requests`);
    await queryRunner.query(`DROP TABLE IF EXISTS employee_attendance`);
  }
}
