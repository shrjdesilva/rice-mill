import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('system_configs')
@Index(['company_id', 'scope_key', 'config_key'], { unique: true })
@Index(['company_id', 'category'])
export class SystemConfigEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 64, default: 'company' })
  scope_key: string;

  @Column({ type: 'varchar', length: 64 })
  category: string;

  @Column({ type: 'varchar', length: 120 })
  config_key: string;

  @Column({ type: 'json' })
  config_value: Record<string, unknown> | string | number | boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  @Column({ type: 'uuid', nullable: true })
  updated_by: string | null;
}
