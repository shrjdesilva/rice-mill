import { Entity, Column, ManyToOne, JoinColumn, OneToMany, OneToOne, Index, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

export enum OwnershipType {
  COMPANY_OWNED_PADDY = 'COMPANY_OWNED_PADDY',
  CUSTOMER_OWNED_PADDY = 'CUSTOMER_OWNED_PADDY',
  COMPANY_OWNED_RICE = 'COMPANY_OWNED_RICE',
  CUSTOMER_OWNED_RICE = 'CUSTOMER_OWNED_RICE',
  COMPANY_OWNED_BYPRODUCT = 'COMPANY_OWNED_BYPRODUCT',
  CUSTOMER_OWNED_BYPRODUCT = 'CUSTOMER_OWNED_BYPRODUCT',
  PACKAGING_MATERIALS = 'PACKAGING_MATERIALS',
  QUARANTINE = 'QUARANTINE',
  REJECTED = 'REJECTED',
}

export enum PaddyLotStatus {
  ACTIVE = 'ACTIVE',
  RESERVED = 'RESERVED',
  PROCESSING = 'PROCESSING',
  DEPLETED = 'DEPLETED',
  QUARANTINE = 'QUARANTINE',
  REJECTED = 'REJECTED',
}

export enum MovementType {
  RECEIPT = 'RECEIPT',
  ISSUE = 'ISSUE',
  TRANSFER = 'TRANSFER',
  PRODUCTION_INPUT = 'PRODUCTION_INPUT',
  PRODUCTION_OUTPUT = 'PRODUCTION_OUTPUT',
  PROCESS_LOSS = 'PROCESS_LOSS',
  ADJUSTMENT = 'ADJUSTMENT',
  REVERSAL = 'REVERSAL',
}

export enum MovementDirection {
  IN = 'IN',
  OUT = 'OUT',
}

export enum BatchType {
  COMPANY_PRODUCTION = 'COMPANY_PRODUCTION',
  CUSTOMER_MILLING = 'CUSTOMER_MILLING',
}

export enum BatchStatus {
  PLANNED = 'PLANNED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  HELD = 'HELD',
  CANCELLED = 'CANCELLED',
}

export enum OutputType {
  WHOLE_RICE = 'WHOLE_RICE',
  BROKEN_RICE = 'BROKEN_RICE',
  BRAN = 'BRAN',
  HUSK = 'HUSK',
  OTHER_BYPRODUCT = 'OTHER_BYPRODUCT',
}

export enum VarianceStatus {
  RECONCILED = 'RECONCILED',
  PENDING_REVIEW = 'PENDING_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Entity('paddy_lots')
@Index(['company_id', 'mill_id'])
@Index(['company_id', 'ownership_type'])
export class PaddyLotEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 64, unique: true })
  lot_number: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 100 })
  warehouse_name: string;

  @Column({ type: 'enum', enum: OwnershipType })
  ownership_type: OwnershipType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  owner_reference: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  owner_name: string | null;

  @Column({ type: 'varchar', length: 100 })
  paddy_variety: string;

  @Column({ type: 'varchar', length: 50, default: 'GRADE_A' })
  grade_code: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  quantity_received_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  current_quantity_kg: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 14.0 })
  moisture_percent: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  unit_cost_lkr: string | null;

  @Column({ type: 'timestamp', precision: 0, default: () => 'CURRENT_TIMESTAMP' })
  received_date: Date;

  @Column({ type: 'enum', enum: PaddyLotStatus, default: PaddyLotStatus.ACTIVE })
  status: PaddyLotStatus;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @OneToMany(() => StockMovementEntity, (movement) => movement.paddy_lot)
  movements: Relation<StockMovementEntity[]>;
}

@Entity('stock_movements')
@Index(['paddy_lot_id', 'created_at'])
@Index(['company_id', 'mill_id'])
export class StockMovementEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  paddy_lot_id: string;

  @ManyToOne(() => PaddyLotEntity, (lot) => lot.movements)
  @JoinColumn({ name: 'paddy_lot_id' })
  paddy_lot: PaddyLotEntity;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'enum', enum: OwnershipType })
  ownership_type: OwnershipType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  owner_reference: string | null;

  @Column({ type: 'enum', enum: MovementType })
  movement_type: MovementType;

  @Column({ type: 'enum', enum: MovementDirection })
  direction: MovementDirection;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  quantity_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  balance_after_kg: string;

  @Column({ type: 'varchar', length: 150 })
  from_location: string;

  @Column({ type: 'varchar', length: 150 })
  to_location: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  source_transaction: string | null;

  @Column({ type: 'uuid', nullable: true })
  reversal_of_id: string | null;

  @Column({ type: 'boolean', default: false })
  is_reversed: boolean;

  @Column({ type: 'boolean', default: false })
  approval_required: boolean;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', precision: 0, nullable: true })
  approved_at: Date | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('production_batches')
@Index(['company_id', 'mill_id'])
@Index(['company_id', 'batch_type'])
export class ProductionBatchEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 64, unique: true })
  batch_number: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 100 })
  warehouse_name: string;

  @Column({ type: 'enum', enum: BatchType })
  batch_type: BatchType;

  @Column({ type: 'enum', enum: OwnershipType })
  ownership_type: OwnershipType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  customer_job_ref: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  customer_name: string | null;

  @Column({ type: 'uuid' })
  paddy_lot_id: string;

  @ManyToOne(() => PaddyLotEntity)
  @JoinColumn({ name: 'paddy_lot_id' })
  paddy_lot: PaddyLotEntity;

  @Column({ type: 'varchar', length: 100 })
  paddy_variety: string;

  @Column({ type: 'varchar', length: 50, default: 'GRADE_A' })
  grade_code: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  input_quantity_kg: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 14.0 })
  moisture_input_percent: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  moisture_output_percent: string | null;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 60.0 })
  recovery_benchmark_percent: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  machine_name: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  operator_name: string | null;

  @Column({ type: 'enum', enum: BatchStatus, default: BatchStatus.PLANNED })
  status: BatchStatus;

  @Column({ type: 'timestamp', precision: 0, default: () => 'CURRENT_TIMESTAMP' })
  process_start_date: Date;

  @Column({ type: 'timestamp', precision: 0, nullable: true })
  process_end_date: Date | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING' })
  qc_status: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  milling_fee_lkr: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => ProductionOutputEntity, (output) => output.production_batch)
  outputs: Relation<ProductionOutputEntity[]>;

  @OneToOne(() => ProductionVarianceEntity, (variance) => variance.production_batch)
  variance: Relation<ProductionVarianceEntity>;
}

@Entity('production_outputs')
@Index(['production_batch_id'])
export class ProductionOutputEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  production_batch_id: string;

  @ManyToOne(() => ProductionBatchEntity, (batch) => batch.outputs)
  @JoinColumn({ name: 'production_batch_id' })
  production_batch: ProductionBatchEntity;

  @Column({ type: 'enum', enum: OutputType })
  output_type: OutputType;

  @Column({ type: 'enum', enum: OwnershipType })
  ownership_type: OwnershipType;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  quantity_kg: string;

  @Column({ type: 'varchar', length: 50, default: 'GRADE_A' })
  quality_grade: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  moisture_percent: string | null;

  @Column({ type: 'varchar', length: 100 })
  target_warehouse: string;

  @Column({ type: 'uuid' })
  recorded_by: string;

  @Column({ type: 'timestamp', precision: 0, default: () => 'CURRENT_TIMESTAMP' })
  recorded_at: Date;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('production_variances')
export class ProductionVarianceEntity extends BaseEntity {
  @Column({ type: 'uuid', unique: true })
  production_batch_id: string;

  @OneToOne(() => ProductionBatchEntity, (batch) => batch.variance)
  @JoinColumn({ name: 'production_batch_id' })
  production_batch: ProductionBatchEntity;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  input_quantity_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  expected_output_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_actual_output_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  whole_rice_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  broken_rice_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  bran_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  husk_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  other_byproduct_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  explained_loss_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  unexplained_variance_kg: string;

  @Column({ type: 'decimal', precision: 6, scale: 2 })
  variance_percent: string;

  @Column({ type: 'enum', enum: VarianceStatus, default: VarianceStatus.PENDING_REVIEW })
  status: VarianceStatus;

  @Column({ type: 'text', nullable: true })
  investigation_notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  submitted_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', precision: 0, nullable: true })
  approved_at: Date | null;
}
