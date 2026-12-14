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
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RbacEnterpriseService } from './rbac-enterprise.service.js';
import {
  CopyRoleDto,
  CreateConflictRuleDto,
  CreateDataScopeDto,
  CreatePermissionDelegationDto,
  CreatePermissionOverrideDto,
  EmergencyRevokeDto,
} from './dto/rbac-enterprise.dto.js';

@ApiTags('M06 – Enterprise Roles & Permissions RBAC')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/m06')
export class RbacEnterpriseController {
  constructor(private readonly service: RbacEnterpriseService) {}

  @Get('dashboard')
  @RequirePermission('system_admin', 'view')
  getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.service.getDashboard(companyId);
  }

  @Post('roles/:id/copy')
  @RequirePermission('system_admin', 'view')
  copyRole(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CopyRoleDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.copyRole(companyId, id, dto, userId);
  }

  @Post('overrides')
  @RequirePermission('system_admin', 'view')
  createOverride(
    @Body() dto: CreatePermissionOverrideDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createOverride(companyId, dto, userId);
  }

  @Post('overrides/:id/approve')
  @RequirePermission('system_admin', 'view')
  approveOverride(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.approveOverride(companyId, id, userId);
  }

  @Post('data-scopes')
  @RequirePermission('system_admin', 'view')
  createDataScope(
    @Body() dto: CreateDataScopeDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createDataScope(companyId, dto, userId);
  }

  @Post('delegations')
  @RequirePermission('system_admin', 'view')
  createDelegation(
    @Body() dto: CreatePermissionDelegationDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createDelegation(companyId, dto, userId);
  }

  @Post('templates/seed-defaults')
  @RequirePermission('system_admin', 'view')
  seedTemplates(@CurrentUser('companyId') companyId: string) {
    return this.service.seedTemplates(companyId);
  }

  @Post('conflicts/seed-defaults')
  @RequirePermission('system_admin', 'view')
  seedConflicts(@CurrentUser('companyId') companyId: string) {
    return this.service.seedConflictRules(companyId);
  }

  @Post('conflicts')
  @RequirePermission('system_admin', 'view')
  createConflict(
    @Body() dto: CreateConflictRuleDto,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.createConflictRule(companyId, dto);
  }

  @Get('conflicts/detect')
  @RequirePermission('system_admin', 'view')
  detectConflicts(@CurrentUser('companyId') companyId: string) {
    return this.service.detectUserConflicts(companyId);
  }

  @Post('emergency-revoke')
  @RequirePermission('system_admin', 'view')
  emergencyRevoke(
    @Body() dto: EmergencyRevokeDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.emergencyRevokeUserAccess(companyId, dto.user_id, dto.reason, userId);
  }
}
