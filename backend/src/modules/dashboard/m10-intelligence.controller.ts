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
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { M10IntelligenceService } from './m10-intelligence.service.js';
import {
  DispatchM10NotificationDto,
  SaveM10DashboardLayoutDto,
  UpdateM10NotificationPrefsDto,
} from './dto/m10-intelligence.dto.js';

@ApiTags('M10 – Dashboard & Notification Management')
@ApiBearerAuth()
@Controller('api/v1/m10')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class M10IntelligenceController {
  constructor(private readonly m10: M10IntelligenceService) {}

  @Get('hub')
  async getHub(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.m10.getHubOverview(companyId, userId);
  }

  @Get('health')
  @RequirePermission('system_admin', 'view')
  async getHealth(@CurrentUser('companyId') companyId: string) {
    return this.m10.getSystemHealth(companyId);
  }

  @Get('mill-comparison')
  async getMillComparison(@CurrentUser('companyId') companyId: string) {
    return this.m10.getMillComparison(companyId);
  }

  @Post('defaults/seed')
  @RequirePermission('system_admin', 'manage')
  async seedDefaults(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.m10.seedDefaults(companyId, userId);
  }

  @Post('notifications')
  async dispatchNotification(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: DispatchM10NotificationDto,
  ) {
    return this.m10.dispatchNotification(companyId, userId, dto);
  }

  @Post('notifications/:id/read')
  async markRead(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.m10.markRead(companyId, userId, id);
  }

  @Post('notifications/:id/acknowledge')
  async acknowledge(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.m10.acknowledge(companyId, userId, id);
  }

  @Post('notifications/mark-all-read')
  async markAllRead(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.m10.markAllRead(companyId, userId);
  }

  @Post('notifications/:id/escalate')
  @RequirePermission('system_admin', 'manage')
  async escalate(
    @CurrentUser('companyId') companyId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.m10.escalateNotification(companyId, id);
  }

  @Post('schedules/:id/toggle')
  @RequirePermission('system_admin', 'manage')
  async toggleSchedule(
    @CurrentUser('companyId') companyId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.m10.toggleSchedule(companyId, id);
  }

  @Put('layouts')
  async saveLayout(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: SaveM10DashboardLayoutDto,
  ) {
    return this.m10.saveLayout(companyId, userId, dto);
  }

  @Put('preferences')
  async updatePreferences(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateM10NotificationPrefsDto,
  ) {
    return this.m10.updatePreferences(companyId, userId, dto);
  }
}
