import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('warehouse_zones')
export class WarehouseZoneEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  warehouse_id: string;

  @Column({ type: 'varchar', length: 40 })
  zone_code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  zone_type: string;

  @Column({ type: 'varchar', length: 30, default: 'ANY' })
  ownership_restriction: string; // ANY, COMPANY_OWNED_ONLY, CUSTOMER_OWNED_ONLY

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  capacity_kg: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_quarantine: boolean;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('warehouse_bins')
export class WarehouseBinEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  warehouse_id: string;

  @Column({ type: 'char', length: 36 })
  zone_id: string;

  @Column({ type: 'varchar', length: 40 })
  bin_code: string;

  @Column({ type: 'varchar', length: 120 })
  label: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  capacity_kg: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  occupied_kg: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  current_ownership: string | null;

  @Column({ type: 'varchar', length: 30, default: 'AVAILABLE' })
  status: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('warehouse_transfers')
export class WarehouseTransferEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  transfer_code: string;

  @Column({ type: 'char', length: 36 })
  source_warehouse_id: string;

  @Column({ type: 'char', length: 36 })
  dest_warehouse_id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  source_bin_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  dest_bin_id: string | null;

  @Column({ type: 'varchar', length: 200 })
  item_description: string;

  @Column({ type: 'varchar', length: 30, default: 'COMPANY_OWNED' })
  ownership_type: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  quantity_kg: string;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  completed_at: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('warehouse_audits')
export class WarehouseAuditEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  warehouse_id: string;

  @Column({ type: 'varchar', length: 40 })
  audit_code: string;

  @Column({ type: 'date' })
  audit_date: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  book_quantity_kg: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  physical_quantity_kg: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  variance_kg: string;

  @Column({ type: 'varchar', length: 30 })
  status: string;

  @Column({ type: 'text', nullable: true })
  findings: string | null;

  @Column({ type: 'char', length: 36 })
  audited_by: string;

  @CreateDateColumn()
  created_at: Date;
}
