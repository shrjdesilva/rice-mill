import {
  Entity,
  Column,
  ManyToOne,
  ManyToMany,
  JoinTable,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { CompanyEntity } from '../../company/entities/company.entity.js';
import { EmployeeEntity } from '../../employees/entities/employee.entity.js';
import { RoleEntity } from '../../roles/entities/role.entity.js';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password_hash: string;

  @Column({ default: true })
  is_active: boolean;

  @ManyToOne(() => CompanyEntity, { nullable: false, createForeignKeyConstraints: false })
  @JoinColumn({ name: 'company_id', referencedColumnName: 'id' })
  company: CompanyEntity;

  @Column()
  company_id: string;

  @ManyToOne(() => EmployeeEntity, { nullable: true, createForeignKeyConstraints: false })
  @JoinColumn({ name: 'employee_id', referencedColumnName: 'id' })
  employee: EmployeeEntity;

  @Column({ nullable: true })
  employee_id: string;

  @ManyToMany(() => RoleEntity, { eager: true })
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  roles: RoleEntity[];

  @Column({ nullable: true })
  last_login: Date;

  @Column({ nullable: true })
  refresh_token_hash: string;

  @Column({ nullable: true })
  refresh_token_expires_at: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @DeleteDateColumn()
  deleted_at: Date;

  // Relations for compatibility with existing code
  @OneToMany('UserRoleEntity', (ur: any) => ur.user)
  user_roles: any[];

  @OneToMany('AuditLogEntity', (log: any) => log.user)
  audit_logs: any[];
}
