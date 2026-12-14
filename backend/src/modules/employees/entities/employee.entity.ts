import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { CompanyEntity } from '../../company/entities/company.entity.js';

@Entity('departments')
export class DepartmentEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @ManyToOne(() => CompanyEntity)
  @JoinColumn({ name: 'company_id' })
  company: CompanyEntity;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string;

  @OneToMany(() => JobDesignationEntity, (designation) => designation.department)
  job_designations: JobDesignationEntity[];
}

@Entity('job_designations')
export class JobDesignationEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'uuid' })
  department_id: string;

  @ManyToOne(() => DepartmentEntity, (dept) => dept.job_designations)
  @JoinColumn({ name: 'department_id' })
  department: DepartmentEntity;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string; // active, inactive, archived

  @OneToMany(() => EmployeeEntity, (emp) => emp.designation)
  employees: EmployeeEntity[];
}

@Entity('employees')
export class EmployeeEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255, unique: true })
  employee_id: string; // Unique identifier like EMP-001

  @Column({ type: 'varchar', length: 255 })
  first_name: string;

  @Column({ type: 'varchar', length: 255 })
  last_name: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @ManyToOne(() => CompanyEntity)
  @JoinColumn({ name: 'company_id' })
  company: CompanyEntity;

  @Column({ type: 'uuid' })
  department_id: string;

  @ManyToOne(() => DepartmentEntity)
  @JoinColumn({ name: 'department_id' })
  department: DepartmentEntity;

  @Column({ type: 'uuid' })
  designation_id: string;

  @ManyToOne(() => JobDesignationEntity, (designation) => designation.employees)
  @JoinColumn({ name: 'designation_id' })
  designation: JobDesignationEntity;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'date', nullable: true })
  date_of_birth: Date | null;

  @Column({ type: 'date', nullable: true })
  hire_date: Date | null;

  @Column({ type: 'date', nullable: true })
  termination_date: Date | null;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string; // active, on_leave, terminated, suspended

  @Column({ type: 'uuid', nullable: true })
  reporting_to_id: string | null; // Manager/supervisor

  @ManyToOne(() => EmployeeEntity, { nullable: true })
  @JoinColumn({ name: 'reporting_to_id' })
  reporting_to: EmployeeEntity;
}

