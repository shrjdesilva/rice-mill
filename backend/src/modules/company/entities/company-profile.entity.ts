import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('company_legal_details')
export class CompanyLegalDetailsEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36, unique: true })
  company_id: string;

  @Column({ type: 'varchar', length: 100, default: 'Sri Lanka' })
  jurisdiction: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  registrar_name: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  incorporation_certificate_no: string | null;

  @Column({ type: 'decimal', precision: 16, scale: 2, nullable: true })
  authorized_capital_lkr: string | null;

  @Column({ type: 'decimal', precision: 16, scale: 2, nullable: true })
  issued_capital_lkr: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  company_secretary: string | null;

  @Column({ type: 'text', nullable: true })
  legal_notes: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  updated_by: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}

@Entity('company_addresses')
export class CompanyAddressEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40, default: 'REGISTERED' })
  address_type: string;

  @Column({ type: 'varchar', length: 200 })
  address_line_1: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  address_line_2: string | null;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  district: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  province: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  postal_code: string | null;

  @Column({ type: 'varchar', length: 80, default: 'Sri Lanka' })
  country: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_primary: boolean;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('company_contacts')
export class CompanyContactEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40, default: 'GENERAL' })
  contact_type: string;

  @Column({ type: 'varchar', length: 120 })
  contact_name: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  designation: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  mobile: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  email: string | null;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_primary: boolean;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('company_directors')
export class CompanyDirectorEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 150 })
  full_name: string;

  @Column({ type: 'varchar', length: 60 })
  nic_or_passport: string;

  @Column({ type: 'varchar', length: 100, default: 'Director' })
  designation: string;

  @Column({ type: 'date' })
  appointment_date: string;

  @Column({ type: 'date', nullable: true })
  resignation_date: string | null;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_authorized_signatory: boolean;

  @Column({ type: 'decimal', precision: 16, scale: 2, nullable: true })
  signing_limit_lkr: string | null;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('company_shareholders')
export class CompanyShareholderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 150 })
  shareholder_name: string;

  @Column({ type: 'varchar', length: 30, default: 'INDIVIDUAL' })
  shareholder_type: string;

  @Column({ type: 'varchar', length: 60 })
  nic_or_reg_no: string;

  @Column({ type: 'varchar', length: 40, default: 'ORDINARY' })
  share_class: string;

  @Column({ type: 'int', default: 0 })
  shares_held: number;

  @Column({ type: 'decimal', precision: 6, scale: 3 })
  ownership_percentage: string;

  @Column({ type: 'date' })
  effective_from: string;

  @Column({ type: 'date', nullable: true })
  effective_to: string | null;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'char', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('company_ownership_history')
export class CompanyOwnershipHistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  shareholder_id: string;

  @Column({ type: 'varchar', length: 30 })
  change_type: string;

  @Column({ type: 'decimal', precision: 6, scale: 3, default: '0.000' })
  previous_percentage: string;

  @Column({ type: 'decimal', precision: 6, scale: 3 })
  new_percentage: string;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ type: 'char', length: 36 })
  recorded_by: string;

  @CreateDateColumn()
  recorded_at: Date;
}

@Entity('company_documents')
export class CompanyDocumentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  document_code: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ type: 'varchar', length: 180 })
  title: string;

  @Column({ type: 'int', default: 1 })
  current_version: number;

  @Column({ type: 'date', nullable: true })
  expiry_date: string | null;

  @Column({ type: 'int', default: 30 })
  renewal_reminder_days: number;

  @Column({ type: 'varchar', length: 30, default: 'PENDING' })
  verification_status: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  restricted_access: boolean;

  @Column({ type: 'char', length: 36, nullable: true })
  verified_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  verified_at: Date | null;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('company_document_versions')
export class CompanyDocumentVersionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  document_id: string;

  @Column({ type: 'int' })
  version_number: number;

  @Column({ type: 'varchar', length: 255 })
  file_name: string;

  @Column({ type: 'varchar', length: 100 })
  mime_type: string;

  @Column({ type: 'int' })
  file_size_bytes: number;

  @Column({ type: 'varchar', length: 500 })
  storage_ref: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  checksum_sha256: string | null;

  @Column({ type: 'char', length: 36 })
  uploaded_by: string;

  @CreateDateColumn()
  uploaded_at: Date;
}

@Entity('company_branding')
export class CompanyBrandingEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36, unique: true })
  company_id: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  logo_url: string | null;

  @Column({ type: 'varchar', length: 20, default: '#064e3b' })
  primary_color: string;

  @Column({ type: 'varchar', length: 20, default: '#d97706' })
  accent_color: string;

  @Column({ type: 'text', nullable: true })
  letterhead_header: string | null;

  @Column({ type: 'text', nullable: true })
  letterhead_footer: string | null;

  @Column({ type: 'text', nullable: true })
  invoice_footer: string | null;

  @Column({ type: 'text', nullable: true })
  quotation_footer: string | null;

  @Column({ type: 'text', nullable: true })
  po_footer: string | null;

  @Column({ type: 'text', nullable: true })
  delivery_note_footer: string | null;

  @Column({ type: 'text', nullable: true })
  email_signature: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  updated_by: string | null;

  @UpdateDateColumn()
  updated_at: Date;
}

@Entity('company_business_activities')
export class CompanyBusinessActivityEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  activity_code: string;

  @Column({ type: 'varchar', length: 180 })
  activity_name: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_primary: boolean;

  @Column({ type: 'varchar', length: 80, nullable: true })
  license_number: string | null;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('company_financial_settings')
export class CompanyFinancialSettingsEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36, unique: true })
  company_id: string;

  @Column({ type: 'varchar', length: 10, default: 'LKR' })
  base_currency: string;

  @Column({ type: 'int', default: 4 })
  fiscal_year_start_month: number;

  @Column({ type: 'int', default: 3 })
  fiscal_year_end_month: number;

  @Column({ type: 'varchar', length: 120, nullable: true })
  tax_regime_reference: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  billing_legal_name: string | null;

  @Column({ type: 'text', nullable: true })
  billing_address: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  reporting_entity_code: string | null;

  @Column({ type: 'varchar', length: 60, default: 'M36' })
  accounting_module_ref: string;

  @Column({ type: 'char', length: 36, nullable: true })
  updated_by: string | null;

  @UpdateDateColumn()
  updated_at: Date;
}

@Entity('company_status_history')
export class CompanyStatusHistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  previous_status: string | null;

  @Column({ type: 'varchar', length: 40 })
  new_status: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approval_reference: string | null;

  @Column({ type: 'char', length: 36 })
  changed_by: string;

  @CreateDateColumn()
  changed_at: Date;
}

@Entity('company_approval_requests')
export class CompanyApprovalRequestEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  request_type: string;

  @Column({ type: 'varchar', length: 40 })
  target_status: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'varchar', length: 30, default: 'PENDING' })
  status: string;

  @Column({ type: 'char', length: 36 })
  submitted_by: string;

  @Column({ type: 'char', length: 36, nullable: true })
  reviewed_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  reviewed_at: Date | null;

  @Column({ type: 'text', nullable: true })
  review_notes: string | null;

  @CreateDateColumn()
  created_at: Date;
}
