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
import { AuditSecurityService } from './audit-security.service.js';
import {
  CreateM08IncidentDto,
  ExportM08EvidenceDto,
  RecordM08DeviceEventDto,
  RecordM08SecurityEventDto,
  UpdateM08IncidentStatusDto,
  UpsertM08RetentionPolicyDto,
} from './dto/audit-security.dto.js';

@ApiTags('M08 – Audit & Security Management')
@ApiBearerAuth()
@Controller('api/v1/m08')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class AuditSecurityController {
  constructor(private readonly sec: AuditSecurityService) {}

  @Get('dashboard')
  @RequirePermission('audit', 'view')
  async getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.sec.getDashboard(companyId);
  }

  @Get('integrity/verify')
  @RequirePermission('audit', 'view')
  async verifyIntegrity(@CurrentUser('companyId') companyId: string) {
    return this.sec.verifyHashChainIntegrity(companyId);
  }

  @Post('defaults/seed')
  @RequirePermission('system_admin', 'manage')
  async seedDefaults(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.sec.seedDefaults(companyId, userId);
  }

  @Post('events')
  @RequirePermission('audit', 'view')
  async recordEvent(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordM08SecurityEventDto,
  ) {
    return this.sec.recordSecurityEvent(companyId, userId, dto);
  }

  @Post('incidents')
  @RequirePermission('audit', 'view')
  async createIncident(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM08IncidentDto,
  ) {
    return this.sec.createIncident(companyId, userId, dto);
  }

  @Post('incidents/:id/status')
  @RequirePermission('system_admin', 'manage')
  async updateIncidentStatus(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateM08IncidentStatusDto,
  ) {
    return this.sec.updateIncidentStatus(companyId, id, userId, dto);
  }

  @Post('devices/events')
  @RequirePermission('audit', 'view')
  async recordDeviceEvent(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordM08DeviceEventDto,
  ) {
    return this.sec.recordDeviceEvent(companyId, userId, dto);
  }

  @Post('exports')
  @RequirePermission('audit', 'view')
  async exportEvidence(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ExportM08EvidenceDto,
  ) {
    return this.sec.exportEvidence(companyId, userId, dto);
  }

  @Post('retention-policies')
  @RequirePermission('system_admin', 'manage')
  async upsertRetentionPolicy(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpsertM08RetentionPolicyDto,
  ) {
    return this.sec.upsertRetentionPolicy(companyId, userId, dto);
  }
}
