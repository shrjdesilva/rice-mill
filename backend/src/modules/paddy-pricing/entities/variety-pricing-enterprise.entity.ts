import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m12_quality_grades')
export class M12QualityGradeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  grade_code: string;

  @Column({ type: 'varchar', length: 120 })
  grade_name: string;

  @Column({ type: 'uuid', nullable: true })
  applicable_variety_id: string | null;

  @Column({ type: 'json', nullable: true })
  inspection_parameters_json: Record<string, any> | null;

  @Column({ type: 'varchar', length: 20, default: 'NONE' })
  adjustment_method: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  adjustment_value: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m12_moisture_standards')
export class M12MoistureStandardEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  standard_code: string;

  @Column({ type: 'uuid', nullable: true })
  variety_id: string | null;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  min_moisture_pct: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  max_moisture_pct: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  rejection_threshold_pct: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PERCENT_DEDUCTION' })
  adjustment_method: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  adjustment_value: string;

  @Column({ type: 'boolean', default: false })
  allow_stacking: boolean;

  @Column({ type: 'date' })
  effective_from: string;

  @Column({ type: 'date', nullable: true })
  effective_to: string | null;

  @Column({ type: 'varchar', length: 30, default: 'APPROVED' })
  approval_status: string;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m12_location_price_rules')
export class M12LocationPriceRuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  rule_code: string;

  @Column({ type: 'varchar', length: 100 })
  district: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  divisional_area: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  collection_zone: string | null;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  variety_id: string | null;

  @Column({ type: 'int', default: 10 })
  priority_order: number;

  @Column({ type: 'varchar', length: 20, default: 'FIXED_PREMIUM' })
  adjustment_method: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  adjustment_value: string;

  @Column({ type: 'date' })
  effective_from: string;

  @Column({ type: 'date', nullable: true })
  effective_to: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  approval_status: string;

  @Column({ type: 'uuid' })
  submitted_by: string;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m12_farmer_price_agreements')
export class M12FarmerPriceAgreementEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  agreement_code: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'uuid', nullable: true })
  farm_id: string | null;

  @Column({ type: 'uuid' })
  variety_id: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  negotiated_rate_per_kg: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  max_quantity_kg: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  used_quantity_kg: string;

  @Column({ type: 'boolean', default: false })
  override_general_pricing: boolean;

  @Column({ type: 'date' })
  effective_from: string;

  @Column({ type: 'date' })
  effective_to: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'uuid' })
  requested_by: string;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m12_price_history_logs')
export class M12PriceHistoryLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  target_type: string;

  @Column({ type: 'uuid' })
  target_id: string;

  @Column({ type: 'uuid', nullable: true })
  variety_id: string | null;

  @Column({ type: 'int', default: 1 })
  version_no: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  previous_price_lkr: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  new_price_lkr: string | null;

  @Column({ type: 'date', nullable: true })
  effective_from: string | null;

  @Column({ type: 'date', nullable: true })
  effective_to: string | null;

  @Column({ type: 'varchar', length: 40 })
  action: string;

  @Column({ type: 'uuid' })
  actor_user_id: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  approval_ref: string | null;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
