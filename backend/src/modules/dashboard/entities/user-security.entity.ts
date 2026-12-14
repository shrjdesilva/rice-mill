import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('user_login_history')
export class UserLoginHistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  company_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  user_id: string | null;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 40 })
  status: string; // SUCCESS, FAILED_INVALID_PASSWORD, FAILED_LOCKED, FAILED_UNKNOWN_USER

  @Column({ type: 'varchar', length: 64, nullable: true })
  ip_address: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  user_agent: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  failure_reason: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('user_access_reviews')
export class UserAccessReviewEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  review_code: string;

  @Column({ type: 'char', length: 36 })
  target_user_id: string;

  @Column({ type: 'varchar', length: 40 })
  review_period: string;

  @Column({ type: 'varchar', length: 40 })
  decision: string; // CERTIFIED, REVOKE_REQUIRED, MODIFIED

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36 })
  reviewed_by: string;

  @CreateDateColumn()
  reviewed_at: Date;
}
