import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDryingCostingByProducts1766000000000 implements MigrationInterface {
  name = 'CreateDryingCostingByProducts1766000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`drying_batches\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`drying_number\` varchar(32) NOT NULL,
        \`paddy_lot_id\` varchar(36) NOT NULL,
        \`ownership_type\` varchar(48) NOT NULL,
        \`dryer_name\` varchar(120) NOT NULL,
        \`input_quantity_kg\` decimal(12,2) NOT NULL,
        \`output_quantity_kg\` decimal(12,2) NULL,
        \`moisture_loss_kg\` decimal(12,2) NULL,
        \`initial_moisture_percent\` decimal(5,2) NOT NULL,
        \`target_moisture_percent\` decimal(5,2) NOT NULL DEFAULT 14.00,
        \`final_moisture_percent\` decimal(5,2) NULL,
        \`temperature_celsius\` decimal(5,2) NULL,
        \`fuel_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`electricity_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`labour_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`total_drying_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`status\` varchar(32) NOT NULL DEFAULT 'IN_PROGRESS',
        \`started_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`completed_at\` timestamp NULL,
        \`created_by\` varchar(36) NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_drying_company_no\` (\`company_id\`, \`drying_number\`),
        INDEX \`IDX_drying_mill_status\` (\`company_id\`, \`mill_id\`, \`status\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`production_batch_costs\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`production_batch_id\` varchar(36) NOT NULL,
        \`paddy_cost_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`transport_cost_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`drying_cost_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`labour_cost_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`electricity_fuel_cost_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`machine_overhead_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`packaging_cost_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`byproduct_credit_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`total_production_cost_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`net_rice_cost_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`output_rice_kg\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`cost_per_kg_lkr\` decimal(12,4) NOT NULL DEFAULT 0.0000,
        \`calculated_by\` varchar(36) NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_pbc_batch\` (\`production_batch_id\`),
        INDEX \`IDX_pbc_company_mill\` (\`company_id\`, \`mill_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`byproduct_lots\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`byproduct_code\` varchar(32) NOT NULL,
        \`source_production_output_id\` varchar(36) NULL,
        \`production_batch_id\` varchar(36) NULL,
        \`byproduct_type\` varchar(32) NOT NULL,
        \`ownership_type\` varchar(48) NOT NULL,
        \`owner_reference\` varchar(100) NULL,
        \`owner_name\` varchar(255) NULL,
        \`settlement_policy\` varchar(32) NOT NULL DEFAULT 'COMPANY_RETAINED',
        \`original_quantity_kg\` decimal(12,2) NOT NULL,
        \`current_quantity_kg\` decimal(12,2) NOT NULL,
        \`unit_valuation_lkr\` decimal(12,2) NULL,
        \`warehouse_name\` varchar(120) NOT NULL DEFAULT 'By-Product Store',
        \`status\` varchar(32) NOT NULL DEFAULT 'AVAILABLE',
        \`created_by\` varchar(36) NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_byproduct_company_code\` (\`company_id\`, \`byproduct_code\`),
        INDEX \`IDX_byproduct_mill_ownership\` (\`company_id\`, \`mill_id\`, \`ownership_type\`, \`byproduct_type\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`byproduct_lots\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`production_batch_costs\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`drying_batches\``);
  }
}
