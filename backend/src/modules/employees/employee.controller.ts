import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import {
  CreateDepartmentDto,
  CreateDesignationDto,
  CreateEmployeeDto,
  EmployeeListQueryDto,
  TerminateEmployeeDto,
  UpdateEmployeeDto,
} from './dto/employee.dto.js';
import { EmployeeService } from './employee.service.js';

@ApiTags('Employees')
@ApiBearerAuth()
@Controller('api/v1/employees')
@UseGuards(JwtAuthGuard, PermissionGuard)
@RequirePermission('employees', 'view')
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  @Get()
  listEmployees(
    @CurrentUser('companyId') companyId: string,
    @Query() query: EmployeeListQueryDto,
  ) {
    return this.employeeService.getEmployeesByCompany(companyId, query.page, query.limit);
  }

  @Get('departments')
  listDepartments(@CurrentUser('companyId') companyId: string) {
    return this.employeeService.getDepartmentsByCompany(companyId);
  }

  @Post('departments')
  @RequirePermission('employees', 'configure')
  createDepartment(
    @CurrentUser('companyId') companyId: string,
    @Body() dto: CreateDepartmentDto,
  ) {
    return this.employeeService.createDepartment(companyId, dto);
  }

  @Get('departments/:departmentId/designations')
  listDesignations(
    @Param('departmentId') departmentId: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.employeeService.getDesignationsByDepartment(departmentId, companyId);
  }

  @Post('departments/:departmentId/designations')
  @RequirePermission('employees', 'configure')
  createDesignation(
    @Param('departmentId') departmentId: string,
    @CurrentUser('companyId') companyId: string,
    @Body() dto: CreateDesignationDto,
  ) {
    return this.employeeService.createJobDesignation(
      departmentId,
      companyId,
      dto,
    );
  }

  @Get(':id')
  getEmployee(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.employeeService.getEmployeeById(id, companyId);
  }

  @Post()
  @RequirePermission('employees', 'create')
  createEmployee(
    @CurrentUser('companyId') companyId: string,
    @Body() dto: CreateEmployeeDto,
  ) {
    return this.employeeService.createEmployee(companyId, dto);
  }

  @Patch(':id')
  @RequirePermission('employees', 'edit')
  updateEmployee(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
    @Body() dto: UpdateEmployeeDto,
  ) {
    return this.employeeService.updateEmployee(id, companyId, dto);
  }

  @Post(':id/terminate')
  @RequirePermission('employees', 'edit')
  terminateEmployee(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
    @Body() dto: TerminateEmployeeDto,
  ) {
    return this.employeeService.terminateEmployee(
      id,
      companyId,
      dto.termination_date ? new Date(dto.termination_date) : new Date(),
    );
  }
}
