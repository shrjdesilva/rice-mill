import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m11_cultivation_seasons')
export class M11CultivationSeasonEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  season_code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 20, default: 'MAHA' })
  season_type: string;

  @Column({ type: 'int' })
  season_year: number;

  @Column({ type: 'date' })
  start_date: string;

  @Column({ type: 'date' })
  end_date: string;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m11_cultivation_records')
export class M11CultivationRecordEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  cultivation_code: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'uuid' })
  farm_id: string;

  @Column({ type: 'uuid' })
  season_id: string;

  @Column({ type: 'varchar', length: 100 })
  paddy_variety: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  cultivated_extent: string;

  @Column({ type: 'varchar', length: 20, default: 'ACRES' })
  extent_unit: string;

  @Column({ type: 'date', nullable: true })
  planting_date: string | null;

  @Column({ type: 'date', nullable: true })
  expected_harvest_date: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  expected_quantity_kg: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  actual_harvest_kg: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PLANNED' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m11_farmer_documents')
export class M11FarmerDocumentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'uuid', nullable: true })
  farm_id: string | null;

  @Column({ type: 'varchar', length: 50 })
  document_category: string;

  @Column({ type: 'varchar', length: 160 })
  title: string;

  @Column({ type: 'varchar', length: 255 })
  file_ref: string;

  @Column({ type: 'int', default: 1 })
  version_no: number;

  @Column({ type: 'date', nullable: true })
  issue_date: string | null;

  @Column({ type: 'date', nullable: true })
  expiry_date: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  verification_status: string;

  @Column({ type: 'uuid', nullable: true })
  verified_by: string | null;

  @Column({ type: 'boolean', default: false })
  is_sensitive: boolean;

  @Column({ type: 'uuid' })
  uploaded_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m11_farmer_agreements')
export class M11FarmerAgreementEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  agreement_code: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'varchar', length: 50 })
  agreement_type: string;

  @Column({ type: 'date' })
  start_date: string;

  @Column({ type: 'date' })
  end_date: string;

  @Column({ type: 'text' })
  terms_summary: string;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m11_farmer_verification_logs')
export class M11FarmerVerificationLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'varchar', length: 40 })
  action: string;

  @Column({ type: 'varchar', length: 30 })
  previous_status: string;

  @Column({ type: 'varchar', length: 30 })
  new_status: string;

  @Column({ type: 'uuid' })
  actor_user_id: string;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
