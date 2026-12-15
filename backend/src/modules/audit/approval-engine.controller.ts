import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ApprovalEngineService } from './approval-engine.service.js';
import {
  CreateM07AuthorityProfileDto,
  CreateM07DelegationDto,
  CreateM07WorkflowDto,
  DecideM07ApprovalRequestDto,
  RecordM07EmergencyApprovalDto,
  ReviewM07EmergencyApprovalDto,
  SubmitM07ApprovalRequestDto,
} from './dto/approval-engine.dto.js';

@ApiTags('M07 – Approval & Authority Engine')
@ApiBearerAuth()
@Controller('api/v1/m07')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class ApprovalEngineController {
  constructor(private readonly engine: ApprovalEngineService) {}

  @Get('dashboard')
  @RequirePermission('audit', 'view')
  async getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.engine.getDashboard(companyId);
  }

  @Post('authorities')
  @RequirePermission('system_admin', 'manage')
  async createAuthority(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM07AuthorityProfileDto,
  ) {
    return this.engine.createAuthorityProfile(companyId, userId, dto);
  }

  @Post('authorities/:id/revoke')
  @RequirePermission('system_admin', 'manage')
  async revokeAuthority(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.engine.revokeAuthorityProfile(companyId, id, userId, reason || 'Revoked by administrator');
  }

  @Post('workflows/seed-defaults')
  @RequirePermission('system_admin', 'manage')
  async seedWorkflows(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.engine.seedDefaultWorkflows(companyId, userId);
  }

  @Post('workflows')
  @RequirePermission('system_admin', 'manage')
  async createWorkflow(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM07WorkflowDto,
  ) {
    return this.engine.createWorkflow(companyId, userId, dto);
  }

  @Post('requests')
  @RequirePermission('audit', 'view')
  async submitRequest(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: SubmitM07ApprovalRequestDto,
  ) {
    return this.engine.submitRequest(companyId, userId, dto);
  }

  @Get('requests/:id')
  @RequirePermission('audit', 'view')
  async getRequestDetails(
    @CurrentUser('companyId') companyId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.engine.getRequestDetails(companyId, id);
  }

  @Post('requests/:id/decide')
  @RequirePermission('audit', 'view')
  async decideRequest(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecideM07ApprovalRequestDto,
  ) {
    return this.engine.decideRequest(companyId, id, userId, dto);
  }

  @Post('requests/:id/resubmit')
  @RequirePermission('audit', 'view')
  async resubmitRequest(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.engine.resubmitReturnedRequest(companyId, id, userId, reason || 'Resubmitted after correction');
  }

  @Post('requests/:id/mark-posted')
  @RequirePermission('system_admin', 'manage')
  async markPosted(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason?: string,
  ) {
    return this.engine.markPosted(companyId, id, userId, reason);
  }

  @Post('delegations')
  @RequirePermission('audit', 'view')
  async createDelegation(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM07DelegationDto,
  ) {
    return this.engine.createDelegation(companyId, userId, dto);
  }

  @Post('delegations/:id/approve')
  @RequirePermission('system_admin', 'manage')
  async approveDelegation(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.engine.approveDelegation(companyId, id, userId);
  }

  @Post('delegations/:id/revoke')
  @RequirePermission('system_admin', 'manage')
  async revokeDelegation(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.engine.revokeDelegation(companyId, id, userId, reason || 'Revoked');
  }

  @Post('emergencies')
  @RequirePermission('system_admin', 'manage')
  async recordEmergency(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordM07EmergencyApprovalDto,
  ) {
    return this.engine.recordEmergencyApproval(companyId, userId, dto);
  }

  @Post('emergencies/:id/review')
  @RequirePermission('system_admin', 'manage')
  async reviewEmergency(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewM07EmergencyApprovalDto,
  ) {
    return this.engine.reviewEmergencyApproval(companyId, id, userId, dto);
  }
}
