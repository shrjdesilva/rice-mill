import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('paddy_varieties')
@Index(['company_id', 'variety_code'], { unique: true })
@Index(['company_id', 'status'])
export class PaddyVarietyEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 32 })
  variety_code: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 48, default: 'NADU' })
  category: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  local_name_sinhala: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  local_name_tamil: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  common_name: string | null;

  @Column({ type: 'text', nullable: true })
  grain_characteristics: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  default_rice_product_ref: string | null;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '60.00' })
  default_recovery_benchmark_percent: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '14.00' })
  standard_moisture_percent: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '22.00' })
  max_moisture_percent: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @OneToMany(() => PaddyPriceRuleEntity, (rule) => rule.variety)
  price_rules: PaddyPriceRuleEntity[];
}

@Entity('paddy_price_rules')
@Index(['company_id', 'variety_id', 'quality_grade', 'approval_status', 'effective_from'])
export class PaddyPriceRuleEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  variety_id: string;

  @Column({ type: 'varchar', length: 32, default: 'STANDARD' })
  quality_grade: string;

  @Column({ type: 'varchar', length: 32, default: 'ALL' })
  season: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  location_district: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  base_price_per_kg_lkr: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '14.00' })
  standard_moisture_percent: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '22.00' })
  max_moisture_percent: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '1.50' })
  moisture_deduction_percent_per_point: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '1.00' })
  foreign_matter_deduction_percent: string;

  @Column({ type: 'date' })
  effective_from: string;

  @Column({ type: 'date', nullable: true })
  effective_to: string | null;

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

  @ManyToOne(() => PaddyVarietyEntity, (variety) => variety.price_rules)
  @JoinColumn({ name: 'variety_id' })
  variety: PaddyVarietyEntity;
}
