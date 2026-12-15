import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('farmers')
@Index(['company_id', 'farmer_code'], { unique: true })
@Index(['company_id', 'nic_number'], { unique: true })
@Index(['company_id', 'phone'])
@Index(['company_id', 'status'])
export class FarmerEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 32 })
  farmer_code: string;

  @Column({ type: 'varchar', length: 255 })
  full_name: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  nic_number: string | null;

  @Column({ type: 'varchar', length: 32 })
  phone: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  alternate_phone: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  district: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  ds_division: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  gn_division: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  bank_name: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  bank_branch: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  bank_account_number: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  bank_account_holder: string | null;

  @Column({ type: 'varchar', length: 32, default: 'CASH' })
  preferred_payment_method: string;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @Column({ type: 'varchar', length: 32, default: 'SMALLHOLDER' })
  farmer_classification: string;

  @Column({ type: 'varchar', length: 32, default: 'ACTIVE' })
  verification_status: string;

  @Column({ type: 'uuid', nullable: true })
  assigned_officer_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  verified_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  verified_at: Date | null;

  @Column({ type: 'text', nullable: true })
  verification_notes: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  created_by: string | null;

  @OneToMany(() => FarmEntity, (farm) => farm.farmer)
  farms: FarmEntity[];
}

@Entity('farms')
@Index(['company_id', 'farm_code'], { unique: true })
@Index(['farmer_id'])
export class FarmEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'varchar', length: 32 })
  farm_code: string;

  @Column({ type: 'varchar', length: 255 })
  farm_name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  location_village: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  district: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  gps_latitude: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  gps_longitude: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  land_area_acres: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  primary_variety: string | null;

  @Column({ type: 'date', nullable: true })
  expected_harvest_date: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  expected_quantity_kg: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  irrigation_type: string | null;

  @Column({ type: 'varchar', length: 32, default: 'OWNED' })
  ownership_arrangement: string;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => FarmerEntity, (farmer) => farmer.farms)
  @JoinColumn({ name: 'farmer_id' })
  farmer: FarmerEntity;
}
