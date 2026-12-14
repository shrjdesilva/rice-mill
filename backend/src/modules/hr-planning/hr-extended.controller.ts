import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { HrExtendedService } from './hr-extended.service.js';
import {
  CreateEmployeeAdvanceDto,
  CreateEmployeeLoanDto,
  CreatePerformanceReviewDto,
  RecordLoanRepaymentDto,
  UploadEmployeeDocumentDto,
} from './dto/hr-extended.dto.js';

@ApiTags('M04 – HR Advances, Loans, Performance & Documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/m04')
export class HrExtendedController {
  constructor(private readonly service: HrExtendedService) {}

  @Get('advances')
  @RequirePermission('employees', 'view')
  listAdvances(@CurrentUser('companyId') companyId: string) {
    return this.service.listAdvances(companyId);
  }

  @Post('advances')
  @RequirePermission('employees', 'advances.manage')
  createAdvance(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateEmployeeAdvanceDto,
  ) {
    return this.service.createAdvance(companyId, userId, dto);
  }

  @Post('advances/:id/approve')
  @RequirePermission('employees', 'advances.manage')
  approveAdvance(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.approveAdvance(companyId, id, userId);
  }

  @Get('loans')
  @RequirePermission('employees', 'view')
  listLoans(@CurrentUser('companyId') companyId: string) {
    return this.service.listLoans(companyId);
  }

  @Post('loans')
  @RequirePermission('employees', 'loans.manage')
  createLoan(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateEmployeeLoanDto,
  ) {
    return this.service.createLoan(companyId, userId, dto);
  }

  @Post('loans/:id/approve')
  @RequirePermission('employees', 'loans.manage')
  approveLoan(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.approveLoan(companyId, id, userId);
  }

  @Post('loans/:id/repay')
  @RequirePermission('employees', 'loans.manage')
  repayLoan(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
    @Body() dto: RecordLoanRepaymentDto,
  ) {
    return this.service.recordLoanRepayment(companyId, id, dto);
  }

  @Get('performance')
  @RequirePermission('employees', 'view')
  listPerformance(@CurrentUser('companyId') companyId: string) {
    return this.service.listPerformance(companyId);
  }

  @Post('performance')
  @RequirePermission('employees', 'performance.manage')
  createPerformance(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreatePerformanceReviewDto,
  ) {
    return this.service.createPerformanceReview(companyId, userId, dto);
  }

  @Get('documents')
  @RequirePermission('employees', 'view')
  listDocuments(@CurrentUser('companyId') companyId: string) {
    return this.service.listDocuments(companyId);
  }

  @Post('documents')
  @RequirePermission('employees', 'documents.manage')
  uploadDocument(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UploadEmployeeDocumentDto,
  ) {
    return this.service.uploadDocument(companyId, userId, dto);
  }
}
