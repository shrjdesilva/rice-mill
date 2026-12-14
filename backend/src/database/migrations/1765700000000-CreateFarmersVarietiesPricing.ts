import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFarmersVarietiesPricing1765700000000 implements MigrationInterface {
  name = 'CreateFarmersVarietiesPricing1765700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`farmers\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`farmer_code\` varchar(32) NOT NULL,
        \`full_name\` varchar(255) NOT NULL,
        \`nic_number\` varchar(32) NULL,
        \`phone\` varchar(32) NOT NULL,
        \`alternate_phone\` varchar(32) NULL,
        \`address\` text NULL,
        \`district\` varchar(100) NULL,
        \`ds_division\` varchar(100) NULL,
        \`gn_division\` varchar(100) NULL,
        \`bank_name\` varchar(120) NULL,
        \`bank_branch\` varchar(120) NULL,
        \`bank_account_number\` varchar(64) NULL,
        \`bank_account_holder\` varchar(255) NULL,
        \`preferred_payment_method\` varchar(32) NOT NULL DEFAULT 'CASH',
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        \`notes\` text NULL,
        \`created_by\` varchar(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_farmers_company_code\` (\`company_id\`, \`farmer_code\`),
        UNIQUE INDEX \`IDX_farmers_company_nic\` (\`company_id\`, \`nic_number\`),
        INDEX \`IDX_farmers_company_phone\` (\`company_id\`, \`phone\`),
        INDEX \`IDX_farmers_company_status\` (\`company_id\`, \`status\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`farms\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`farmer_id\` varchar(36) NOT NULL,
        \`farm_code\` varchar(32) NOT NULL,
        \`farm_name\` varchar(255) NOT NULL,
        \`location_village\` varchar(255) NULL,
        \`district\` varchar(100) NULL,
        \`gps_latitude\` decimal(10,7) NULL,
        \`gps_longitude\` decimal(10,7) NULL,
        \`land_area_acres\` decimal(10,2) NULL,
        \`primary_variety\` varchar(100) NULL,
        \`expected_harvest_date\` date NULL,
        \`expected_quantity_kg\` decimal(12,2) NULL,
        \`irrigation_type\` varchar(64) NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_farms_company_code\` (\`company_id\`, \`farm_code\`),
        INDEX \`IDX_farms_farmer\` (\`farmer_id\`),
        CONSTRAINT \`FK_farms_farmer\` FOREIGN KEY (\`farmer_id\`) REFERENCES \`farmers\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`paddy_varieties\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`variety_code\` varchar(32) NOT NULL,
        \`name\` varchar(150) NOT NULL,
        \`category\` varchar(48) NOT NULL DEFAULT 'NADU',
        \`default_recovery_benchmark_percent\` decimal(5,2) NOT NULL DEFAULT 60.00,
        \`standard_moisture_percent\` decimal(5,2) NOT NULL DEFAULT 14.00,
        \`max_moisture_percent\` decimal(5,2) NOT NULL DEFAULT 22.00,
        \`description\` text NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_paddy_varieties_company_code\` (\`company_id\`, \`variety_code\`),
        INDEX \`IDX_paddy_varieties_company_status\` (\`company_id\`, \`status\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`paddy_price_rules\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`variety_id\` varchar(36) NOT NULL,
        \`quality_grade\` varchar(32) NOT NULL DEFAULT 'STANDARD',
        \`season\` varchar(32) NOT NULL DEFAULT 'ALL',
        \`location_district\` varchar(100) NULL,
        \`base_price_per_kg_lkr\` decimal(12,2) NOT NULL,
        \`standard_moisture_percent\` decimal(5,2) NOT NULL DEFAULT 14.00,
        \`max_moisture_percent\` decimal(5,2) NOT NULL DEFAULT 22.00,
        \`moisture_deduction_percent_per_point\` decimal(5,2) NOT NULL DEFAULT 1.50,
        \`foreign_matter_deduction_percent\` decimal(5,2) NOT NULL DEFAULT 1.00,
        \`effective_from\` date NOT NULL,
        \`effective_to\` date NULL,
        \`approval_status\` varchar(32) NOT NULL DEFAULT 'PENDING_APPROVAL',
        \`submitted_by\` varchar(36) NULL,
        \`approved_by\` varchar(36) NULL,
        \`approved_at\` timestamp NULL,
        \`approval_notes\` text NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_paddy_price_rules_lookup\` (\`company_id\`, \`variety_id\`, \`quality_grade\`, \`approval_status\`, \`effective_from\`),
        CONSTRAINT \`FK_paddy_price_rules_variety\` FOREIGN KEY (\`variety_id\`) REFERENCES \`paddy_varieties\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`paddy_price_rules\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`paddy_varieties\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`farms\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`farmers\``);
  }
}
