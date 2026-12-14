import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('chart_of_accounts')
@Index(['company_id', 'account_code'], { unique: true })
@Index(['company_id', 'account_type'])
export class ChartOfAccountEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 32 })
  account_code: string;

  @Column({ type: 'varchar', length: 255 })
  account_name: string;

  @Column({ type: 'varchar', length: 32 })
  account_type: string; // ASSET | LIABILITY | EQUITY | REVENUE | EXPENSE

  @Column({ type: 'varchar', length: 48, default: 'GENERAL' })
  sub_type: string;

  @Column({ type: 'tinyint', default: 0 })
  is_system_account: boolean;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('journal_entries')
@Index(['company_id', 'entry_number'], { unique: true })
@Index(['company_id', 'entry_date', 'status'])
export class JournalEntryEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 32 })
  entry_number: string;

  @Column({ type: 'date' })
  entry_date: string;

  @Column({ type: 'varchar', length: 32, default: 'MANUAL' })
  reference_type: string;

  @Column({ type: 'uuid', nullable: true })
  reference_id: string | null;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  total_debit_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  total_credit_lkr: string;

  @Column({ type: 'varchar', length: 32, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  submitted_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  posted_at: Date | null;

  @Column({ type: 'uuid', nullable: true })
  reversal_of_entry_id: string | null;

  @OneToMany(() => JournalLineEntity, (line) => line.journal_entry)
  lines: JournalLineEntity[];
}

@Entity('journal_lines')
@Index(['journal_entry_id'])
@Index(['account_id'])
export class JournalLineEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  journal_entry_id: string;

  @Column({ type: 'uuid' })
  account_id: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  debit_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  credit_lkr: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  line_description: string | null;

  @ManyToOne(() => JournalEntryEntity, (entry) => entry.lines)
  @JoinColumn({ name: 'journal_entry_id' })
  journal_entry: JournalEntryEntity;

  @ManyToOne(() => ChartOfAccountEntity)
  @JoinColumn({ name: 'account_id' })
  account: ChartOfAccountEntity;
}
