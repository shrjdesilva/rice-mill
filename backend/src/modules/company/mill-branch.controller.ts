import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { MillBranchService } from './mill-branch.service.js';
import {
  CreateEmployeeLocationAssignmentDto,
  CreateInterMillTransferDto,
  CreateMillCapacityDto,
  CreateMillDepartmentDto,
  CreateMillInfrastructureDto,
  CreateMillScheduleDto,
  ReceiveTransferDto,
  RecordShutdownDto,
  RegisterM02BranchDto,
  RegisterM02MillDto,
  ReopenMillDto,
  UpsertMillBusinessConfigDto,
} from './dto/mill-branch.dto.js';

@ApiTags('M02 – Mill & Branch Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/m02')
export class MillBranchController {
  constructor(private readonly service: MillBranchService) {}

  @Get('dashboard')
  @RequirePermission('mill', 'view')
  getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.service.getDashboardOverview(companyId);
  }

  @Get('hierarchy')
  @RequirePermission('mill', 'view')
  getHierarchy(@CurrentUser('companyId') companyId: string) {
    return this.service.getCompanyLocationHierarchy(companyId);
  }

  @Post('mills')
  @RequirePermission('mill', 'create')
  registerMill(
    @Body() dto: RegisterM02MillDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.registerMill(dto, userId);
  }

  @Post('mills/:id/approve')
  @RequirePermission('mill', 'approve')
  approveMill(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.approveMill(companyId, id, userId);
  }

  @Get('mills/:id/profile')
  @RequirePermission('mill', 'view')
  getMillProfile(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.getMillProfile(companyId, id);
  }

  @Post('mills/:id/capacities')
  @RequirePermission('mill', 'capacity.manage')
  addCapacity(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateMillCapacityDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.addCapacity(companyId, id, dto, userId);
  }

  @Post('mills/:id/infrastructure')
  @RequirePermission('mill', 'infrastructure.manage')
  addInfrastructure(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateMillInfrastructureDto,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.addInfrastructure(companyId, id, dto);
  }

  @Post('mills/:id/schedules')
  @RequirePermission('mill', 'operating_schedule.manage')
  addSchedule(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateMillScheduleDto,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.addOperatingSchedule(companyId, id, dto);
  }

  @Post('mills/:id/departments/seed-defaults')
  @RequirePermission('mill', 'department.manage')
  seedDepartments(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.seedMillDepartments(companyId, id);
  }

  @Post('mills/:id/departments')
  @RequirePermission('mill', 'department.manage')
  addDepartment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateMillDepartmentDto,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.addMillDepartment(companyId, id, dto);
  }

  @Put('mills/:id/business-config')
  @RequirePermission('mill', 'edit')
  upsertConfig(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpsertMillBusinessConfigDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.upsertBusinessConfig(companyId, id, dto, userId);
  }

  @Post('mills/:id/shutdown')
  @RequirePermission('mill', 'suspend')
  recordShutdown(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RecordShutdownDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.recordShutdown(companyId, id, dto, userId);
  }

  @Post('mills/:id/reopen')
  @RequirePermission('mill', 'reactivate')
  reopenMill(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReopenMillDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.reopenMill(companyId, id, dto.reason, userId);
  }

  @Post('branches')
  @RequirePermission('branch', 'create')
  registerBranch(
    @Body() dto: RegisterM02BranchDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.registerBranch(dto, userId);
  }

  @Post('employee-assignments')
  @RequirePermission('mill', 'employee_assignment.manage')
  createAssignment(
    @Body() dto: CreateEmployeeLocationAssignmentDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createLocationAssignment(companyId, dto, userId);
  }

  @Post('transfers')
  @RequirePermission('mill', 'transfer.view')
  createTransfer(
    @Body() dto: CreateInterMillTransferDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createTransfer(companyId, dto, userId);
  }

  @Post('transfers/:id/approve')
  @RequirePermission('mill', 'approve')
  approveTransfer(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.approveTransfer(companyId, id, userId);
  }

  @Post('transfers/:id/receive')
  @RequirePermission('mill', 'transfer.view')
  receiveTransfer(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReceiveTransferDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.receiveTransfer(companyId, id, dto, userId);
  }
}
