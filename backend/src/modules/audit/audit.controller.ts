import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuditService } from './audit.service.js';
import {
  ListApprovalWorkflowsDto,
  ListAuditLogsDto,
  ReviewApprovalWorkflowDto,
} from './dto/audit.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Audit & Approvals')
@ApiBearerAuth()
@Controller('api/v1/audit')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('logs')
  @RequirePermission('audit', 'view')
  async listAuditLogs(@Query() query: ListAuditLogsDto) {
    return this.auditService.listAuditLogs(query);
  }

  @Get('approvals')
  @RequirePermission('audit', 'view')
  async listApprovals(@Query() query: ListApprovalWorkflowsDto) {
    return this.auditService.listApprovalWorkflows(query);
  }

  @Post('approvals/:id/approve')
  @RequirePermission('system_admin', 'view')
  async approveWorkflow(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewApprovalWorkflowDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.auditService.approveWorkflow(id, dto.reason, userId);
  }

  @Post('approvals/:id/reject')
  @RequirePermission('system_admin', 'view')
  async rejectWorkflow(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewApprovalWorkflowDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.auditService.rejectWorkflow(id, dto.reason, userId);
  }
}
