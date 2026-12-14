import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDepartmentDto,
  CreateDesignationDto,
  CreateEmployeeDto,
  UpdateEmployeeDto,
} from './dto/employee.dto.js';
import {
  DepartmentEntity,
  EmployeeEntity,
  JobDesignationEntity,
} from './entities/employee.entity.js';

@Injectable()
export class EmployeeService {
  constructor(
    @InjectRepository(DepartmentEntity)
    private readonly departmentRepository: Repository<DepartmentEntity>,
    @InjectRepository(JobDesignationEntity)
    private readonly designationRepository: Repository<JobDesignationEntity>,
    @InjectRepository(EmployeeEntity)
    private readonly employeeRepository: Repository<EmployeeEntity>,
  ) {}

  async createDepartment(
    companyId: string,
    dto: CreateDepartmentDto,
  ): Promise<DepartmentEntity> {
    const name = dto.name.trim();
    const existing = await this.departmentRepository.findOneBy({
      company_id: companyId,
      name,
    });
    if (existing) {
      throw new ConflictException(`Department "${name}" already exists in this company`);
    }

    return this.departmentRepository.save(
      this.departmentRepository.create({
        company_id: companyId,
        name,
        description: dto.description?.trim() || null,
        status: 'active',
      }),
    );
  }

  async getDepartmentsByCompany(companyId: string): Promise<DepartmentEntity[]> {
    return this.departmentRepository.find({
      where: { company_id: companyId },
      relations: ['job_designations'],
      order: { name: 'ASC' },
    });
  }

  async createJobDesignation(
    departmentId: string,
    companyId: string,
    dto: CreateDesignationDto,
  ): Promise<JobDesignationEntity> {
    const department = await this.getDepartment(departmentId, companyId);
    const name = dto.name.trim();
    const existing = await this.designationRepository.findOneBy({
      department_id: department.id,
      name,
    });
    if (existing) {
      throw new ConflictException(`Designation "${name}" already exists in this department`);
    }

    return this.designationRepository.save(
      this.designationRepository.create({
        department_id: department.id,
        name,
        description: dto.description?.trim() || null,
        status: 'active',
      }),
    );
  }

  async getDesignationsByDepartment(
    departmentId: string,
    companyId: string,
  ): Promise<JobDesignationEntity[]> {
    const department = await this.getDepartment(departmentId, companyId);
    return this.designationRepository.find({
      where: { department_id: department.id, status: 'active' },
      order: { name: 'ASC' },
    });
  }

  async createEmployee(
    companyId: string,
    dto: CreateEmployeeDto,
  ): Promise<EmployeeEntity> {
    await this.assertOrgAssignment(
      companyId,
      dto.department_id,
      dto.designation_id,
    );
    await this.assertReportingEmployee(companyId, dto.reporting_to_id);

    const employeeId = dto.employee_id.trim();
    const existing = await this.employeeRepository.findOneBy({
      employee_id: employeeId,
    });
    if (existing) {
      throw new ConflictException(`Employee with ID ${employeeId} already exists`);
    }

    const employee = this.employeeRepository.create({
      ...dto,
      employee_id: employeeId,
      company_id: companyId,
      hire_date: dto.hire_date ? new Date(dto.hire_date) : null,
      status: 'active',
    });
    return this.employeeRepository.save(employee);
  }

  async getEmployeesByCompany(
    companyId: string,
    page = 1,
    limit = 10,
  ): Promise<{ data: EmployeeEntity[]; total: number; page: number; limit: number }> {
    const [data, total] = await this.employeeRepository.findAndCount({
      where: { company_id: companyId },
      relations: ['department', 'designation'],
      order: { employee_id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, total, page, limit };
  }

  async getEmployeeById(id: string, companyId: string): Promise<EmployeeEntity> {
    const employee = await this.employeeRepository.findOne({
      where: { id, company_id: companyId },
      relations: ['department', 'designation'],
    });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }
    return employee;
  }

  async updateEmployee(
    id: string,
    companyId: string,
    dto: UpdateEmployeeDto,
  ): Promise<EmployeeEntity> {
    const employee = await this.getEmployeeById(id, companyId);
    const departmentId = dto.department_id ?? employee.department_id;
    const designationId = dto.designation_id ?? employee.designation_id;
    if (dto.department_id !== undefined || dto.designation_id !== undefined) {
      await this.assertOrgAssignment(companyId, departmentId, designationId);
    }

    if (dto.reporting_to_id !== undefined) {
      await this.assertReportingEmployee(companyId, dto.reporting_to_id);
    }
    if (dto.employee_id && dto.employee_id !== employee.employee_id) {
      const existing = await this.employeeRepository.findOneBy({
        employee_id: dto.employee_id.trim(),
      });
      if (existing) {
        throw new ConflictException('Another employee with this ID already exists');
      }
    }

    Object.assign(employee, {
      ...dto,
      employee_id: dto.employee_id?.trim() ?? employee.employee_id,
      hire_date:
        dto.hire_date === undefined
          ? employee.hire_date
          : dto.hire_date
            ? new Date(dto.hire_date)
            : null,
    });
    return this.employeeRepository.save(employee);
  }

  async terminateEmployee(
    id: string,
    companyId: string,
    terminationDate: Date,
  ): Promise<EmployeeEntity> {
    const employee = await this.getEmployeeById(id, companyId);
    employee.status = 'terminated';
    employee.termination_date = terminationDate;
    return this.employeeRepository.save(employee);
  }

  private async getDepartment(
    id: string,
    companyId: string,
  ): Promise<DepartmentEntity> {
    const department = await this.departmentRepository.findOneBy({
      id,
      company_id: companyId,
    });
    if (!department) {
      throw new NotFoundException('Department not found in this company');
    }
    return department;
  }

  private async assertOrgAssignment(
    companyId: string,
    departmentId: string,
    designationId: string,
  ): Promise<void> {
    const department = await this.getDepartment(departmentId, companyId);
    const designation = await this.designationRepository.findOneBy({
      id: designationId,
      department_id: department.id,
      status: 'active',
    });
    if (!designation || designation.department_id !== department.id) {
      throw new NotFoundException(
        'Designation not found in the selected department',
      );
    }
  }

  private async assertReportingEmployee(
    companyId: string,
    reportingToId?: string | null,
  ): Promise<void> {
    if (!reportingToId) return;
    const manager = await this.employeeRepository.findOneBy({
      id: reportingToId,
      company_id: companyId,
      status: 'active',
    });
    if (!manager) {
      throw new NotFoundException('Reporting employee not found in this company');
    }
  }
}
