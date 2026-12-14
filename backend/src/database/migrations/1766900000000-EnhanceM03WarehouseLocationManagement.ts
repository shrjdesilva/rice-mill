import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM03WarehouseLocationManagement1766900000000 implements MigrationInterface {
  name = 'EnhanceM03WarehouseLocationManagement1766900000000';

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
    await this.addColumnIfMissing(queryRunner, 'warehouses', 'company_id', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'warehouses', 'mill_id', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'warehouses', 'warehouse_code', 'VARCHAR(32) NULL');
    await this.addColumnIfMissing(queryRunner, 'warehouses', 'current_utilized_kg', 'DECIMAL(14,2) NOT NULL DEFAULT 0.00');
    await this.addColumnIfMissing(queryRunner, 'warehouses', 'ownership_policy', "VARCHAR(30) NOT NULL DEFAULT 'SEGREGATED'");
    await this.addColumnIfMissing(queryRunner, 'warehouses', 'manager_name', 'VARCHAR(120) NULL');

    await queryRunner.query(`
      UPDATE warehouses w
      LEFT JOIN branches b ON b.id = w.branch_id
      LEFT JOIN mills m ON m.id = b.mill_id
      SET w.mill_id = COALESCE(w.mill_id, b.mill_id),
          w.company_id = COALESCE(w.company_id, b.company_id, m.company_id),
          w.warehouse_code = COALESCE(w.warehouse_code, CONCAT('WH-', UPPER(LEFT(REPLACE(w.id, '-', ''), 6))))
      WHERE w.company_id IS NULL OR w.mill_id IS NULL OR w.warehouse_code IS NULL
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS warehouse_zones (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        warehouse_id CHAR(36) NOT NULL,
        zone_code VARCHAR(40) NOT NULL,
        name VARCHAR(120) NOT NULL,
        zone_type VARCHAR(40) NOT NULL,
        ownership_restriction VARCHAR(30) NOT NULL DEFAULT 'ANY',
        capacity_kg DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        is_quarantine TINYINT(1) NOT NULL DEFAULT 0,
        status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_wh_zone_code (warehouse_id, zone_code),
        INDEX idx_wh_zone_wh (company_id, warehouse_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS warehouse_bins (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        warehouse_id CHAR(36) NOT NULL,
        zone_id CHAR(36) NOT NULL,
        bin_code VARCHAR(40) NOT NULL,
        label VARCHAR(120) NOT NULL,
        capacity_kg DECIMAL(14,2) NOT NULL,
        occupied_kg DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        current_ownership VARCHAR(30) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_wh_bin_code (warehouse_id, bin_code),
        INDEX idx_wh_bin_zone (company_id, zone_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS warehouse_transfers (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        transfer_code VARCHAR(40) NOT NULL,
        source_warehouse_id CHAR(36) NOT NULL,
        dest_warehouse_id CHAR(36) NOT NULL,
        source_bin_id CHAR(36) NULL,
        dest_bin_id CHAR(36) NULL,
        item_description VARCHAR(200) NOT NULL,
        ownership_type VARCHAR(30) NOT NULL DEFAULT 'COMPANY_OWNED',
        quantity_kg DECIMAL(14,2) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        created_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        completed_at TIMESTAMP NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_wh_trf_code (company_id, transfer_code),
        INDEX idx_wh_trf_comp (company_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS warehouse_audits (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        warehouse_id CHAR(36) NOT NULL,
        audit_code VARCHAR(40) NOT NULL,
        audit_date DATE NOT NULL,
        book_quantity_kg DECIMAL(14,2) NOT NULL,
        physical_quantity_kg DECIMAL(14,2) NOT NULL,
        variance_kg DECIMAL(14,2) NOT NULL,
        status VARCHAR(30) NOT NULL,
        findings TEXT NULL,
        audited_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_wh_audit_code (company_id, audit_code),
        INDEX idx_wh_audit_wh (company_id, warehouse_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS warehouse_audits`);
    await queryRunner.query(`DROP TABLE IF EXISTS warehouse_transfers`);
    await queryRunner.query(`DROP TABLE IF EXISTS warehouse_bins`);
    await queryRunner.query(`DROP TABLE IF EXISTS warehouse_zones`);
  }
}
