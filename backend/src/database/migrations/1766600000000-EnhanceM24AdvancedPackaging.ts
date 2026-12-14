import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM24AdvancedPackaging1766600000000 implements MigrationInterface {
  name = 'EnhanceM24AdvancedPackaging1766600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS packaging_bag_sizes (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        code VARCHAR(32) NOT NULL,
        label VARCHAR(64) NOT NULL,
        weight_kg DECIMAL(8,2) NOT NULL,
        underweight_tolerance_g DECIMAL(8,2) NOT NULL DEFAULT 0.00,
        overweight_tolerance_g DECIMAL(8,2) NOT NULL DEFAULT 50.00,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_bag_size_code (company_id, code),
        INDEX idx_bag_size_company (company_id, is_active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS packaging_bag_designs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        design_code VARCHAR(40) NOT NULL,
        brand_name VARCHAR(100) NOT NULL,
        rice_product_name VARCHAR(120) NOT NULL,
        bag_size_id CHAR(36) NOT NULL,
        bag_material VARCHAR(50) NOT NULL,
        design_name VARCHAR(120) NOT NULL,
        printing_version VARCHAR(40) NOT NULL DEFAULT 'v1.0',
        supplier_id CHAR(36) NULL,
        supplier_name VARCHAR(120) NULL,
        purchase_price_lkr DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        barcode_format VARCHAR(30) NOT NULL DEFAULT 'EAN13',
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_bag_design_code (company_id, design_code),
        INDEX idx_bag_design_company (company_id, bag_size_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS packaging_materials (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        material_code VARCHAR(40) NOT NULL,
        name VARCHAR(150) NOT NULL,
        category VARCHAR(40) NOT NULL,
        bag_size_id CHAR(36) NULL,
        bag_design_id CHAR(36) NULL,
        unit_of_measure VARCHAR(20) NOT NULL DEFAULT 'PCS',
        unit_cost_lkr DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        current_stock_qty DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        reorder_level_qty DECIMAL(14,2) NOT NULL DEFAULT 100.00,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_pkg_mat_code (company_id, mill_id, material_code),
        INDEX idx_pkg_mat_mill (company_id, mill_id, category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS packaging_material_movements (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        material_id CHAR(36) NOT NULL,
        movement_type VARCHAR(30) NOT NULL,
        quantity DECIMAL(14,2) NOT NULL,
        balance_after DECIMAL(14,2) NOT NULL,
        reference_id CHAR(36) NULL,
        notes TEXT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pkg_mov_mat (material_id, created_at),
        INDEX idx_pkg_mov_mill (company_id, mill_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS packing_orders (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        order_number VARCHAR(40) NOT NULL,
        source_finished_goods_lot_id CHAR(36) NOT NULL,
        source_production_batch_id CHAR(36) NULL,
        source_paddy_batch_ref VARCHAR(80) NULL,
        ownership_type VARCHAR(30) NOT NULL,
        owner_reference VARCHAR(120) NULL,
        rice_product_name VARCHAR(120) NOT NULL,
        brand_name VARCHAR(100) NULL,
        bag_size_id CHAR(36) NOT NULL,
        bag_size_kg DECIMAL(8,2) NOT NULL,
        bag_design_id CHAR(36) NULL,
        packaging_material_id CHAR(36) NULL,
        rice_input_kg DECIMAL(12,2) NOT NULL,
        expected_bags INT NOT NULL,
        actual_completed_bags INT NOT NULL DEFAULT 0,
        actual_packed_weight_kg DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        remaining_loose_rice_kg DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        damaged_bags INT NOT NULL DEFAULT 0,
        material_wastage_qty DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        packing_variance_kg DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        variance_flagged TINYINT(1) NOT NULL DEFAULT 0,
        packing_line VARCHAR(60) NOT NULL DEFAULT 'LINE-1',
        operator_name VARCHAR(100) NOT NULL,
        supervisor_id CHAR(36) NULL,
        started_at TIMESTAMP NULL,
        completed_at TIMESTAMP NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
        output_finished_goods_lot_id CHAR(36) NULL,
        batch_trace_code VARCHAR(80) NOT NULL,
        qr_payload TEXT NULL,
        packaging_cost_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        cost_per_kg_lkr DECIMAL(12,4) NOT NULL DEFAULT 0.0000,
        created_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_packing_order_num (company_id, order_number),
        UNIQUE KEY uq_packing_trace (company_id, batch_trace_code),
        INDEX idx_pko_mill_status (company_id, mill_id, status),
        INDEX idx_pko_source_lot (source_finished_goods_lot_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS packing_weight_checks (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        packing_order_id CHAR(36) NOT NULL,
        sample_number INT NOT NULL,
        target_weight_kg DECIMAL(8,3) NOT NULL,
        actual_weight_kg DECIMAL(8,3) NOT NULL,
        deviation_g DECIMAL(10,2) NOT NULL,
        status VARCHAR(30) NOT NULL,
        supervisor_approved TINYINT(1) NOT NULL DEFAULT 0,
        supervisor_id CHAR(36) NULL,
        notes TEXT NULL,
        checked_by CHAR(36) NOT NULL,
        checked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pwc_order (packing_order_id, checked_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS repacking_orders (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        repack_number VARCHAR(40) NOT NULL,
        source_packed_lot_id CHAR(36) NOT NULL,
        original_packing_order_id CHAR(36) NULL,
        original_batch_trace_code VARCHAR(80) NOT NULL,
        action_type VARCHAR(30) NOT NULL,
        damaged_bags_count INT NOT NULL DEFAULT 0,
        repacked_bags_count INT NOT NULL DEFAULT 0,
        target_bag_size_id CHAR(36) NULL,
        replacement_material_id CHAR(36) NULL,
        qc_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
        repacking_cost_lkr DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        output_lot_id CHAR(36) NULL,
        reason TEXT NOT NULL,
        approved_by CHAR(36) NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_repack_num (company_id, repack_number),
        INDEX idx_repack_mill (company_id, mill_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS repacking_orders`);
    await queryRunner.query(`DROP TABLE IF EXISTS packing_weight_checks`);
    await queryRunner.query(`DROP TABLE IF EXISTS packing_orders`);
    await queryRunner.query(`DROP TABLE IF EXISTS packaging_material_movements`);
    await queryRunner.query(`DROP TABLE IF EXISTS packaging_materials`);
    await queryRunner.query(`DROP TABLE IF EXISTS packaging_bag_designs`);
    await queryRunner.query(`DROP TABLE IF EXISTS packaging_bag_sizes`);
  }
}
