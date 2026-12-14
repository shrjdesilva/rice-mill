import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

export enum UserMillAccessStatus {
  ACTIVE = 'active',
  REVOKED = 'revoked',
}

@Entity('user_mill_access')
@Index(['user_id', 'mill_id'], { unique: true })
@Index(['company_id', 'mill_id', 'status'])
@Index(['user_id', 'status'])
export class UserMillAccessEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  granted_by: string;

  @Column({ type: 'enum', enum: UserMillAccessStatus, default: UserMillAccessStatus.ACTIVE })
  status: UserMillAccessStatus;

  @Column({ type: 'timestamp', precision: 0, default: () => 'CURRENT_TIMESTAMP' })
  granted_at: Date;

  @Column({ type: 'timestamp', precision: 0, nullable: true })
  revoked_at: Date | null;
}
