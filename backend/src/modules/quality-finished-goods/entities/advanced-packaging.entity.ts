import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('packaging_bag_sizes')
export class PackagingBagSizeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 32 })
  code: string;

  @Column({ type: 'varchar', length: 64 })
  label: string;

  @Column({ type: 'decimal', precision: 8, scale: 2 })
  weight_kg: string;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  underweight_tolerance_g: string;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '50.00' })
  overweight_tolerance_g: string;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @Column({ type: 'char', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('packaging_bag_designs')
export class PackagingBagDesignEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  design_code: string;

  @Column({ type: 'varchar', length: 100 })
  brand_name: string;

  @Column({ type: 'varchar', length: 120 })
  rice_product_name: string;

  @Column({ type: 'char', length: 36 })
  bag_size_id: string;

  @Column({ type: 'varchar', length: 50 })
  bag_material: string;

  @Column({ type: 'varchar', length: 120 })
  design_name: string;

  @Column({ type: 'varchar', length: 40, default: 'v1.0' })
  printing_version: string;

  @Column({ type: 'char', length: 36, nullable: true })
  supplier_id: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  supplier_name: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  purchase_price_lkr: string;

  @Column({ type: 'varchar', length: 30, default: 'EAN13' })
  barcode_format: string;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @Column({ type: 'char', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('packaging_materials')
export class PackagingMaterialEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  material_code: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  category: string;

  @Column({ type: 'char', length: 36, nullable: true })
  bag_size_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  bag_design_id: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PCS' })
  unit_of_measure: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  unit_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  current_stock_qty: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '100.00' })
  reorder_level_qty: string;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}

@Entity('packaging_material_movements')
export class PackagingMaterialMovementEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'char', length: 36 })
  material_id: string;

  @Column({ type: 'varchar', length: 30 })
  movement_type: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  quantity: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  balance_after: string;

  @Column({ type: 'char', length: 36, nullable: true })
  reference_id: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('packing_orders')
export class PackingOrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  order_number: string;

  @Column({ type: 'char', length: 36 })
  source_finished_goods_lot_id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  source_production_batch_id: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  source_paddy_batch_ref: string | null;

  @Column({ type: 'varchar', length: 30 })
  ownership_type: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  owner_reference: string | null;

  @Column({ type: 'varchar', length: 120 })
  rice_product_name: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  brand_name: string | null;

  @Column({ type: 'char', length: 36 })
  bag_size_id: string;

  @Column({ type: 'decimal', precision: 8, scale: 2 })
  bag_size_kg: string;

  @Column({ type: 'char', length: 36, nullable: true })
  bag_design_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  packaging_material_id: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  rice_input_kg: string;

  @Column({ type: 'int' })
  expected_bags: number;

  @Column({ type: 'int', default: 0 })
  actual_completed_bags: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  actual_packed_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  remaining_loose_rice_kg: string;

  @Column({ type: 'int', default: 0 })
  damaged_bags: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  material_wastage_qty: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  packing_variance_kg: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  variance_flagged: boolean;

  @Column({ type: 'varchar', length: 60, default: 'LINE-1' })
  packing_line: string;

  @Column({ type: 'varchar', length: 100 })
  operator_name: string;

  @Column({ type: 'char', length: 36, nullable: true })
  supervisor_id: string | null;

  @Column({ type: 'timestamp', nullable: true })
  started_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  completed_at: Date | null;

  @Column({ type: 'varchar', length: 30, default: 'DRAFT' })
  status: string;

  @Column({ type: 'char', length: 36, nullable: true })
  output_finished_goods_lot_id: string | null;

  @Column({ type: 'varchar', length: 80 })
  batch_trace_code: string;

  @Column({ type: 'text', nullable: true })
  qr_payload: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  packaging_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  cost_per_kg_lkr: string;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}

@Entity('packing_weight_checks')
export class PackingWeightCheckEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  packing_order_id: string;

  @Column({ type: 'int' })
  sample_number: number;

  @Column({ type: 'decimal', precision: 8, scale: 3 })
  target_weight_kg: string;

  @Column({ type: 'decimal', precision: 8, scale: 3 })
  actual_weight_kg: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  deviation_g: string;

  @Column({ type: 'varchar', length: 30 })
  status: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  supervisor_approved: boolean;

  @Column({ type: 'char', length: 36, nullable: true })
  supervisor_id: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36 })
  checked_by: string;

  @CreateDateColumn()
  checked_at: Date;
}

@Entity('repacking_orders')
export class RepackingOrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  repack_number: string;

  @Column({ type: 'char', length: 36 })
  source_packed_lot_id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  original_packing_order_id: string | null;

  @Column({ type: 'varchar', length: 80 })
  original_batch_trace_code: string;

  @Column({ type: 'varchar', length: 30 })
  action_type: string;

  @Column({ type: 'int', default: 0 })
  damaged_bags_count: number;

  @Column({ type: 'int', default: 0 })
  repacked_bags_count: number;

  @Column({ type: 'char', length: 36, nullable: true })
  target_bag_size_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  replacement_material_id: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING' })
  qc_status: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  repacking_cost_lkr: string;

  @Column({ type: 'char', length: 36, nullable: true })
  output_lot_id: string | null;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @CreateDateColumn()
  created_at: Date;
}
