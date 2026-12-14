import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { HrPlanningService } from './hr-planning.service.js';
import {
  CompleteProductionScheduleDto,
  CreateLeaveRequestDto,
  CreatePayrollRunDto,
  CreateProductionScheduleDto,
  RecordAttendanceDto,
} from './dto/hr-planning.dto.js';

@ApiTags('HR Payroll & Production Planning (M04, M21)')
@ApiBearerAuth()
@Controller('api/v1/hr-planning')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class HrPlanningController {
  constructor(private readonly service: HrPlanningService) {}

  // ==================== Attendance ====================

  @Get('attendance')
  @RequirePermission('employees', 'view')
  listAttendance(@Request() req: any, @Query('mill_id') millId?: string) {
    return this.service.listAttendance((req.user.companyId || req.user.company_id), millId);
  }

  @Post('attendance')
  @RequirePermission('employees', 'edit')
  recordAttendance(@Request() req: any, @Body() dto: RecordAttendanceDto) {
    return this.service.recordAttendance((req.user.companyId || req.user.company_id), (req.user.userId || req.user.id), dto);
  }

  // ==================== Leave Requests ====================

  @Get('leaves')
  @RequirePermission('employees', 'view')
  listLeaves(@Request() req: any) {
    return this.service.listLeaves((req.user.companyId || req.user.company_id));
  }

  @Post('leaves')
  @RequirePermission('employees', 'create')
  createLeave(@Request() req: any, @Body() dto: CreateLeaveRequestDto) {
    return this.service.createLeaveRequest((req.user.companyId || req.user.company_id), (req.user.userId || req.user.id), dto);
  }

  @Post('leaves/:id/approve')
  @RequirePermission('employees', 'edit')
  approveLeave(@Request() req: any, @Param('id') id: string) {
    return this.service.approveLeaveRequest((req.user.companyId || req.user.company_id), id, (req.user.userId || req.user.id));
  }

  @Post('leaves/:id/reject')
  @RequirePermission('employees', 'edit')
  rejectLeave(@Request() req: any, @Param('id') id: string) {
    return this.service.rejectLeaveRequest((req.user.companyId || req.user.company_id), id, (req.user.userId || req.user.id));
  }

  // ==================== Payroll Runs ====================

  @Get('payroll')
  @RequirePermission('finance', 'view')
  listPayroll(@Request() req: any, @Query('pay_period') payPeriod?: string) {
    return this.service.listPayrollRuns((req.user.companyId || req.user.company_id), payPeriod);
  }

  @Post('payroll')
  @RequirePermission('finance', 'post')
  createPayroll(@Request() req: any, @Body() dto: CreatePayrollRunDto) {
    return this.service.createPayrollRun((req.user.companyId || req.user.company_id), (req.user.userId || req.user.id), dto);
  }

  @Post('payroll/:id/approve')
  @RequirePermission('finance', 'approve')
  approvePayroll(@Request() req: any, @Param('id') id: string) {
    return this.service.approvePayrollRun((req.user.companyId || req.user.company_id), id, (req.user.userId || req.user.id));
  }

  @Post('payroll/:id/mark-paid')
  @RequirePermission('finance', 'approve')
  markPaid(@Request() req: any, @Param('id') id: string) {
    return this.service.markPayrollPaid((req.user.companyId || req.user.company_id), id);
  }

  // ==================== M21 Production Schedules ====================

  @Get('schedules')
  @RequirePermission('production', 'view')
  listSchedules(@Request() req: any, @Query('mill_id') millId?: string) {
    return this.service.listSchedules((req.user.companyId || req.user.company_id), millId);
  }

  @Post('schedules')
  @RequirePermission('production', 'create')
  createSchedule(@Request() req: any, @Body() dto: CreateProductionScheduleDto) {
    return this.service.createSchedule((req.user.companyId || req.user.company_id), (req.user.userId || req.user.id), dto);
  }

  @Post('schedules/:id/complete')
  @RequirePermission('production', 'edit')
  completeSchedule(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: CompleteProductionScheduleDto,
  ) {
    return this.service.completeSchedule((req.user.companyId || req.user.company_id), id, dto);
  }
}
