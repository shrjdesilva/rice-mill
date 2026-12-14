import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { CreateEmployeeDto } from './dto/employee.dto.js';
import { EmployeeService } from './employee.service.js';

const companyId = '22222222-2222-4222-8222-222222222222';
const otherCompanyId = '33333333-3333-4333-8333-333333333333';
const departmentId = '44444444-4444-4444-8444-444444444444';
const designationId = '55555555-5555-4555-8555-555555555555';

const employeeInput: CreateEmployeeDto = {
  employee_id: 'EMP-001',
  first_name: 'Asha',
  last_name: 'Perera',
  department_id: departmentId,
  designation_id: designationId,
};

function createService(options?: {
  department?: { id: string; company_id: string } | null;
  designation?: { id: string; department_id: string } | null;
}) {
  const departmentRepository = {
    findOneBy: vi.fn().mockResolvedValue(
      options?.department === undefined
        ? { id: departmentId, company_id: companyId }
        : options.department,
    ),
    create: vi.fn((value) => value),
    save: vi.fn(async (value) => value),
  };
  const designationRepository = {
    findOneBy: vi.fn().mockResolvedValue(
      options?.designation === undefined
        ? { id: designationId, department_id: departmentId }
        : options.designation,
    ),
    create: vi.fn((value) => value),
    save: vi.fn(async (value) => value),
  };
  const employeeRepository = {
    findOneBy: vi.fn().mockResolvedValue(null),
    findOne: vi.fn().mockResolvedValue(null),
    create: vi.fn((value) => value),
    save: vi.fn(async (value) => value),
  };

  return {
    service: new EmployeeService(
      departmentRepository as never,
      designationRepository as never,
      employeeRepository as never,
    ),
    departmentRepository,
    designationRepository,
    employeeRepository,
  };
}

describe('EmployeeService', () => {
  it('creates an employee only after validating organization scope', async () => {
    const { service, departmentRepository, employeeRepository } = createService();

    await service.createEmployee(companyId, employeeInput);

    expect(departmentRepository.findOneBy).toHaveBeenCalledWith({
      id: departmentId,
      company_id: companyId,
    });
    expect(employeeRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        employee_id: 'EMP-001',
        company_id: companyId,
        department_id: departmentId,
        designation_id: designationId,
      }),
    );
  });

  it('rejects a department belonging to a different company', async () => {
    const { service, employeeRepository } = createService({
      department: null,
    });

    await expect(
      service.createEmployee(companyId, employeeInput),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(employeeRepository.create).not.toHaveBeenCalled();
  });

  it('rejects a designation that does not belong to the selected department', async () => {
    const { service, employeeRepository } = createService({
      designation: { id: designationId, department_id: otherCompanyId },
    });

    await expect(
      service.createEmployee(companyId, employeeInput),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(employeeRepository.create).not.toHaveBeenCalled();
  });

  it('scopes employee lookups to the authenticated company', async () => {
    const { service, employeeRepository } = createService();
    const employeeId = '66666666-6666-4666-8666-666666666666';

    await expect(
      service.getEmployeeById(employeeId, companyId),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(employeeRepository.findOne).toHaveBeenCalledWith({
      where: { id: employeeId, company_id: companyId },
      relations: ['department', 'designation'],
    });
  });
});
