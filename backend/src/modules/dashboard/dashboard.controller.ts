import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import {
  AssignUserRoleDto,
  CreateAccessReviewDto,
  CreateAdminUserDto,
  GrantMillAccessDto,
  ResetUserPasswordDto,
  UpdateUserStatusDto,
} from './dto/dashboard-access.dto.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('system')
  @RequirePermission('system_admin', 'view')
  getSystemOverview() {
    return this.dashboardService.getSystemOverview();
  }

  @Get('operations')
  @RequirePermission('operations_dashboard', 'view')
  getOperationsOverview(
    @CurrentUser('userId') userId: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.dashboardService.getOperationsOverview({ userId, companyId });
  }

  @Get('admin/users')
  @RequirePermission('system_admin', 'view')
  listUsers() {
    return this.dashboardService.listUsers();
  }

  @Post('admin/users')
  @RequirePermission('system_admin', 'view')
  createAdminUser(
    @Body() dto: CreateAdminUserDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') actorId: string,
  ) {
    return this.dashboardService.createAdminUser(dto, companyId, actorId);
  }

  @Patch('admin/users/:id/status')
  @RequirePermission('system_admin', 'view')
  updateUserStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser('userId') actorId: string,
  ) {
    return this.dashboardService.updateUserStatus(id, dto.is_active, actorId);
  }

  @Post('admin/users/:id/reset-password')
  @RequirePermission('system_admin', 'view')
  resetUserPassword(
    @Param('id') id: string,
    @Body() dto: ResetUserPasswordDto,
    @CurrentUser('userId') actorId: string,
  ) {
    return this.dashboardService.resetUserPassword(id, dto.new_password, actorId);
  }

  @Post('admin/users/:id/revoke-sessions')
  @RequirePermission('system_admin', 'view')
  revokeUserSessions(
    @Param('id') id: string,
    @CurrentUser('userId') actorId: string,
  ) {
    return this.dashboardService.revokeUserSessions(id, actorId);
  }

  @Get('admin/login-history')
  @RequirePermission('system_admin', 'view')
  listLoginHistory(@CurrentUser('companyId') companyId: string) {
    return this.dashboardService.listLoginHistory(companyId);
  }

  @Get('admin/access-reviews')
  @RequirePermission('system_admin', 'view')
  listAccessReviews(@CurrentUser('companyId') companyId: string) {
    return this.dashboardService.listAccessReviews(companyId);
  }

  @Post('admin/access-reviews')
  @RequirePermission('system_admin', 'view')
  createAccessReview(
    @Body() dto: CreateAccessReviewDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') reviewerId: string,
  ) {
    return this.dashboardService.createAccessReview(companyId, dto, reviewerId);
  }

  @Get('admin/mills')
  @RequirePermission('system_admin', 'view')
  listMills() {
    return this.dashboardService.listMills();
  }

  @Get('admin/roles')
  @RequirePermission('system_admin', 'view')
  listRoles() {
    return this.dashboardService.listRoles();
  }

  @Get('admin/mill-access')
  @RequirePermission('system_admin', 'view')
  listMillAccess() {
    return this.dashboardService.listMillAccess();
  }

  @Get('admin/user-roles')
  @RequirePermission('system_admin', 'view')
  listUserRoles() {
    return this.dashboardService.listUserRoles();
  }

  @Post('admin/mill-access')
  @RequirePermission('system_admin', 'view')
  grantMillAccess(
    @Body() dto: GrantMillAccessDto,
    @CurrentUser('userId') actorId: string,
  ) {
    return this.dashboardService.grantMillAccess(dto, actorId);
  }

  @Delete('admin/mill-access/:id')
  @RequirePermission('system_admin', 'view')
  revokeMillAccess(
    @Param('id') id: string,
    @CurrentUser('userId') actorId: string,
  ) {
    return this.dashboardService.revokeMillAccess(id, actorId);
  }

  @Post('admin/user-roles')
  @RequirePermission('system_admin', 'view')
  assignRole(
    @Body() dto: AssignUserRoleDto,
    @CurrentUser('userId') actorId: string,
  ) {
    return this.dashboardService.assignRole(dto, actorId);
  }

  @Delete('admin/user-roles/:id')
  @RequirePermission('system_admin', 'view')
  revokeRole(
    @Param('id') id: string,
    @CurrentUser('userId') actorId: string,
  ) {
    return this.dashboardService.revokeUserRole(id, actorId);
  }
}
