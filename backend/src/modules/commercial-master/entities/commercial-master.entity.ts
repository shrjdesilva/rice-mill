import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('rice_products')
@Index(['company_id', 'sku_code'], { unique: true })
@Index(['company_id', 'barcode'], { unique: true })
export class RiceProductEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 48 })
  sku_code: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  barcode: string | null;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  brand_name: string | null;

  @Column({ type: 'varchar', length: 32, default: 'BRANDED' })
  sales_model: string;

  @Column({ type: 'varchar', length: 100 })
  rice_variety: string;

  @Column({ type: 'varchar', length: 48, default: 'GRADE_A' })
  grade: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  bag_size_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  wholesale_price_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  retail_price_lkr: string;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('shops')
@Index(['company_id', 'shop_code'], { unique: true })
@Index(['company_id', 'business_reg_no'], { unique: true })
@Index(['company_id', 'phone'])
@Index(['company_id', 'territory'])
export class ShopEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 32 })
  shop_code: string;

  @Column({ type: 'varchar', length: 255 })
  shop_name: string;

  @Column({ type: 'varchar', length: 255 })
  owner_name: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  business_reg_no: string | null;

  @Column({ type: 'varchar', length: 32 })
  phone: string;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  district: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  territory: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  gps_latitude: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  gps_longitude: string | null;

  @Column({ type: 'varchar', length: 32, default: 'RETAIL' })
  shop_category: string;

  @Column({ type: 'uuid', nullable: true })
  assigned_rep_user_id: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  credit_limit_lkr: string;

  @Column({ type: 'int', default: 0 })
  credit_days: number;

  @Column({ type: 'date', nullable: true })
  credit_expiry_date: string | null;

  @Column({ type: 'varchar', length: 32, default: 'CASH_ONLY' })
  credit_status: string;

  @Column({ type: 'varchar', length: 32, default: 'PENDING_APPROVAL' })
  approval_status: string;

  @Column({ type: 'uuid', nullable: true })
  submitted_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @Column({ type: 'text', nullable: true })
  approval_notes: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('shop_visits')
@Index(['company_id', 'client_sync_id'], { unique: true })
@Index(['company_id', 'shop_id', 'visit_date'])
export class ShopVisitEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  shop_id: string;

  @Column({ type: 'uuid' })
  sales_rep_user_id: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  client_sync_id: string | null;

  @Column({ type: 'date' })
  visit_date: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  gps_latitude: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  gps_longitude: string | null;

  @Column({ type: 'int', nullable: true })
  physical_stock_bags: number | null;

  @Column({ type: 'text', nullable: true })
  stock_condition_notes: string | null;

  @Column({ type: 'tinyint', default: 0 })
  order_requested: boolean;

  @Column({ type: 'tinyint', default: 0 })
  return_requested: boolean;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  collection_lkr: string;

  @Column({ type: 'date', nullable: true })
  next_followup_date: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => ShopEntity)
  @JoinColumn({ name: 'shop_id' })
  shop: ShopEntity;
}
