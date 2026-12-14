import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('drying_batches')
@Index(['company_id', 'drying_number'], { unique: true })
@Index(['company_id', 'mill_id', 'status'])
export class DryingBatchEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  drying_number: string;

  @Column({ type: 'uuid' })
  paddy_lot_id: string;

  @Column({ type: 'varchar', length: 48 })
  ownership_type: string;

  @Column({ type: 'varchar', length: 120 })
  dryer_name: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  input_quantity_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  output_quantity_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  moisture_loss_kg: string | null;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  initial_moisture_percent: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '14.00' })
  target_moisture_percent: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  final_moisture_percent: string | null;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  temperature_celsius: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  fuel_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  electricity_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  labour_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  total_drying_cost_lkr: string;

  @Column({ type: 'varchar', length: 32, default: 'IN_PROGRESS' })
  status: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  started_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  completed_at: Date | null;

  @Column({ type: 'uuid', nullable: true })
  created_by: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('production_batch_costs')
@Index(['production_batch_id'], { unique: true })
@Index(['company_id', 'mill_id'])
export class ProductionBatchCostEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'uuid' })
  production_batch_id: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  paddy_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  transport_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  drying_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  labour_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  electricity_fuel_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  machine_overhead_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  packaging_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  byproduct_credit_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  total_production_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  net_rice_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  output_rice_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  cost_per_kg_lkr: string;

  @Column({ type: 'uuid', nullable: true })
  calculated_by: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('byproduct_lots')
@Index(['company_id', 'byproduct_code'], { unique: true })
@Index(['company_id', 'mill_id', 'ownership_type', 'byproduct_type'])
export class ByProductLotEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  byproduct_code: string;

  @Column({ type: 'uuid', nullable: true })
  source_production_output_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  production_batch_id: string | null;

  @Column({ type: 'varchar', length: 32 })
  byproduct_type: string;

  @Column({ type: 'varchar', length: 48 })
  ownership_type: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  owner_reference: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  owner_name: string | null;

  @Column({ type: 'varchar', length: 32, default: 'COMPANY_RETAINED' })
  settlement_policy: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  original_quantity_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  current_quantity_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  unit_valuation_lkr: string | null;

  @Column({ type: 'varchar', length: 120, default: 'By-Product Store' })
  warehouse_name: string;

  @Column({ type: 'varchar', length: 32, default: 'AVAILABLE' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  created_by: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
