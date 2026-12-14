import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductsShopsFieldSales1766100000000 implements MigrationInterface {
  name = 'CreateProductsShopsFieldSales1766100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`rice_products\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`sku_code\` varchar(48) NOT NULL,
        \`barcode\` varchar(64) NULL,
        \`name\` varchar(255) NOT NULL,
        \`brand_name\` varchar(120) NULL,
        \`sales_model\` varchar(32) NOT NULL DEFAULT 'BRANDED',
        \`rice_variety\` varchar(100) NOT NULL,
        \`grade\` varchar(48) NOT NULL DEFAULT 'GRADE_A',
        \`bag_size_kg\` decimal(10,2) NOT NULL,
        \`wholesale_price_lkr\` decimal(12,2) NOT NULL,
        \`retail_price_lkr\` decimal(12,2) NOT NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_rice_products_company_sku\` (\`company_id\`, \`sku_code\`),
        UNIQUE INDEX \`IDX_rice_products_company_barcode\` (\`company_id\`, \`barcode\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`shops\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`shop_code\` varchar(32) NOT NULL,
        \`shop_name\` varchar(255) NOT NULL,
        \`owner_name\` varchar(255) NOT NULL,
        \`business_reg_no\` varchar(64) NULL,
        \`phone\` varchar(32) NOT NULL,
        \`address\` text NULL,
        \`district\` varchar(100) NULL,
        \`territory\` varchar(100) NULL,
        \`gps_latitude\` decimal(10,7) NULL,
        \`gps_longitude\` decimal(10,7) NULL,
        \`shop_category\` varchar(32) NOT NULL DEFAULT 'RETAIL',
        \`assigned_rep_user_id\` varchar(36) NULL,
        \`credit_limit_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`credit_days\` int NOT NULL DEFAULT 0,
        \`credit_expiry_date\` date NULL,
        \`credit_status\` varchar(32) NOT NULL DEFAULT 'CASH_ONLY',
        \`approval_status\` varchar(32) NOT NULL DEFAULT 'PENDING_APPROVAL',
        \`submitted_by\` varchar(36) NULL,
        \`approved_by\` varchar(36) NULL,
        \`approved_at\` timestamp NULL,
        \`approval_notes\` text NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_shops_company_code\` (\`company_id\`, \`shop_code\`),
        UNIQUE INDEX \`IDX_shops_company_brn\` (\`company_id\`, \`business_reg_no\`),
        INDEX \`IDX_shops_company_phone\` (\`company_id\`, \`phone\`),
        INDEX \`IDX_shops_company_territory\` (\`company_id\`, \`territory\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`shop_visits\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`shop_id\` varchar(36) NOT NULL,
        \`sales_rep_user_id\` varchar(36) NOT NULL,
        \`client_sync_id\` varchar(64) NULL,
        \`visit_date\` date NOT NULL,
        \`gps_latitude\` decimal(10,7) NULL,
        \`gps_longitude\` decimal(10,7) NULL,
        \`physical_stock_bags\` int NULL,
        \`stock_condition_notes\` text NULL,
        \`order_requested\` tinyint(1) NOT NULL DEFAULT 0,
        \`return_requested\` tinyint(1) NOT NULL DEFAULT 0,
        \`collection_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`next_followup_date\` date NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_shop_visits_sync\` (\`company_id\`, \`client_sync_id\`),
        INDEX \`IDX_shop_visits_shop_date\` (\`company_id\`, \`shop_id\`, \`visit_date\`),
        CONSTRAINT \`FK_shop_visits_shop\` FOREIGN KEY (\`shop_id\`) REFERENCES \`shops\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`shop_visits\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`shops\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`rice_products\``);
  }
}
