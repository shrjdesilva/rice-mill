import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import {
  OwnershipType,
  ProductionOutputEntity,
} from '../../inventory-production/entities/inventory-production.entity.js';

export enum FinishedGoodsStatus {
  QUARANTINE = 'QUARANTINE',
  RELEASED = 'RELEASED',
  DOWNGRADED = 'DOWNGRADED',
  REJECTED = 'REJECTED',
}

export enum QualityInspectionDecision {
  RELEASED = 'RELEASED',
  DOWNGRADED = 'DOWNGRADED',
  REJECTED = 'REJECTED',
}

export enum FinishedGoodsMovementType {
  PRODUCTION_OUTPUT = 'PRODUCTION_OUTPUT',
  INSPECTION_DISPOSITION = 'INSPECTION_DISPOSITION',
  PACKAGING_INPUT = 'PACKAGING_INPUT',
  PACKAGING_OUTPUT = 'PACKAGING_OUTPUT',
}

export enum FinishedGoodsMovementDirection {
  IN = 'IN',
  OUT = 'OUT',
  TRANSFER = 'TRANSFER',
}

@Entity('finished_goods_lots')
@Index(['company_id', 'mill_id', 'status'])
@Index(['source_production_output_id', 'company_id'])
@Index(['source_finished_goods_lot_id'])
@Index(['barcode'], { unique: true })
@Index(['lot_number'], { unique: true })
export class FinishedGoodsLotEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 64 })
  lot_number: string;

  @Column({ type: 'varchar', length: 64 })
  barcode: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'uuid' })
  source_production_output_id: string;

  @ManyToOne(() => ProductionOutputEntity)
  @JoinColumn({ name: 'source_production_output_id' })
  source_production_output: ProductionOutputEntity;

  @Column({ type: 'uuid', nullable: true })
  source_finished_goods_lot_id: string | null;

  @ManyToOne(() => FinishedGoodsLotEntity, { nullable: true })
  @JoinColumn({ name: 'source_finished_goods_lot_id' })
  source_finished_goods_lot: FinishedGoodsLotEntity | null;

  @Column({ type: 'uuid', nullable: true })
  packaging_run_id: string | null;

  @Column({ type: 'enum', enum: OwnershipType })
  ownership_type: OwnershipType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  owner_reference: string | null;

  @Column({ type: 'varchar', length: 100 })
  warehouse_name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  product_sku: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  brand_name: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  original_quantity_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  current_quantity_kg: string;

  @Column({ type: 'varchar', length: 50 })
  quality_grade: string;

  @Column({ type: 'enum', enum: FinishedGoodsStatus })
  status: FinishedGoodsStatus;

  @Column({ type: 'int', nullable: true })
  package_count: number | null;

  @Column({ type: 'decimal', precision: 8, scale: 2, nullable: true })
  package_size_kg: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => QualityInspectionEntity, (inspection) => inspection.finished_goods_lot)
  inspections: Relation<QualityInspectionEntity[]>;

  @OneToMany(
    () => FinishedGoodsStockMovementEntity,
    (movement) => movement.finished_goods_lot,
  )
  stock_movements: Relation<FinishedGoodsStockMovementEntity[]>;
}

@Entity('quality_inspections')
@Index(['company_id', 'finished_goods_lot_id'], { unique: true })
export class QualityInspectionEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  finished_goods_lot_id: string;

  @ManyToOne(() => FinishedGoodsLotEntity)
  @JoinColumn({ name: 'finished_goods_lot_id' })
  finished_goods_lot: FinishedGoodsLotEntity;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'enum', enum: QualityInspectionDecision })
  decision: QualityInspectionDecision;

  @Column({ type: 'json', nullable: true })
  measurements: Record<string, unknown> | null;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'uuid' })
  inspected_by: string;

  @Column({ type: 'timestamp', precision: 0 })
  inspected_at: Date;
}

@Entity('packaging_runs')
@Index(['company_id', 'mill_id', 'created_at'])
export class PackagingRunEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'uuid' })
  source_finished_goods_lot_id: string;

  @ManyToOne(() => FinishedGoodsLotEntity)
  @JoinColumn({ name: 'source_finished_goods_lot_id' })
  source_finished_goods_lot: FinishedGoodsLotEntity;

  @Column({ type: 'uuid', nullable: true, unique: true })
  output_finished_goods_lot_id: string | null;

  @ManyToOne(() => FinishedGoodsLotEntity, { nullable: true })
  @JoinColumn({ name: 'output_finished_goods_lot_id' })
  output_lot: FinishedGoodsLotEntity | null;

  @Column({ type: 'enum', enum: OwnershipType })
  ownership_type: OwnershipType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  owner_reference: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  product_sku: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  brand_name: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  packaging_material: string | null;

  @Column({ type: 'int' })
  package_count: number;

  @Column({ type: 'decimal', precision: 8, scale: 2 })
  package_size_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_quantity_kg: string;

  @Column({ type: 'uuid' })
  created_by: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('finished_goods_stock_movements')
@Index(['finished_goods_lot_id', 'created_at'])
@Index(['company_id', 'mill_id'])
export class FinishedGoodsStockMovementEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  finished_goods_lot_id: string;

  @ManyToOne(() => FinishedGoodsLotEntity)
  @JoinColumn({ name: 'finished_goods_lot_id' })
  finished_goods_lot: FinishedGoodsLotEntity;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'enum', enum: OwnershipType })
  ownership_type: OwnershipType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  owner_reference: string | null;

  @Column({ type: 'enum', enum: FinishedGoodsMovementType })
  movement_type: FinishedGoodsMovementType;

  @Column({ type: 'enum', enum: FinishedGoodsMovementDirection })
  direction: FinishedGoodsMovementDirection;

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
  related_lot_id: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({
    type: 'timestamp',
    precision: 0,
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;
}

