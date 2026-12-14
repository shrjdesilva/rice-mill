import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSuppliersMaintenanceUtilities1766400000000 implements MigrationInterface {
  name = 'CreateSuppliersMaintenanceUtilities1766400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`suppliers\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`supplier_code\` varchar(32) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`category\` varchar(32) NOT NULL DEFAULT 'GENERAL',
        \`phone\` varchar(32) NOT NULL,
        \`email\` varchar(255) NULL,
        \`address\` text NULL,
        \`tax_reg_no\` varchar(64) NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_suppliers_company_code\` (\`company_id\`, \`supplier_code\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`supplier_purchase_orders\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`po_number\` varchar(32) NOT NULL,
        \`supplier_id\` varchar(36) NOT NULL,
        \`po_date\` date NOT NULL,
        \`description\` text NOT NULL,
        \`total_amount_lkr\` decimal(14,2) NOT NULL,
        \`grn_received_amount_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`invoiced_amount_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`three_way_match_status\` varchar(32) NOT NULL DEFAULT 'PENDING',
        \`status\` varchar(32) NOT NULL DEFAULT 'PENDING_APPROVAL',
        \`submitted_by\` varchar(36) NULL,
        \`approved_by\` varchar(36) NULL,
        \`approved_at\` timestamp NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_spo_company_no\` (\`company_id\`, \`po_number\`),
        CONSTRAINT \`FK_spo_supplier\` FOREIGN KEY (\`supplier_id\`) REFERENCES \`suppliers\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`mill_machines\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`machine_code\` varchar(32) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`machine_type\` varchar(32) NOT NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'OPERATIONAL',
        \`last_service_date\` date NULL,
        \`next_service_date\` date NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_machines_company_code\` (\`company_id\`, \`machine_code\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`maintenance_work_orders\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`work_order_number\` varchar(32) NOT NULL,
        \`machine_id\` varchar(36) NOT NULL,
        \`maintenance_type\` varchar(32) NOT NULL DEFAULT 'PREVENTIVE',
        \`reported_date\` date NOT NULL,
        \`downtime_hours\` decimal(8,2) NOT NULL DEFAULT 0.00,
        \`spare_parts_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`labour_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`total_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`status\` varchar(32) NOT NULL DEFAULT 'OPEN',
        \`completed_at\` timestamp NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_mwo_company_no\` (\`company_id\`, \`work_order_number\`),
        CONSTRAINT \`FK_mwo_machine\` FOREIGN KEY (\`machine_id\`) REFERENCES \`mill_machines\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`utility_logs\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`log_date\` date NOT NULL,
        \`utility_type\` varchar(32) NOT NULL,
        \`meter_reading_start\` decimal(14,2) NULL,
        \`meter_reading_end\` decimal(14,2) NULL,
        \`consumption_units\` decimal(14,2) NOT NULL,
        \`unit_of_measure\` varchar(32) NOT NULL DEFAULT 'kWh',
        \`unit_rate_lkr\` decimal(12,4) NOT NULL,
        \`total_cost_lkr\` decimal(14,2) NOT NULL,
        \`recorded_by\` varchar(36) NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_utility_mill_date\` (\`company_id\`, \`mill_id\`, \`log_date\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`utility_logs\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`maintenance_work_orders\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`mill_machines\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`supplier_purchase_orders\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`suppliers\``);
  }
}
