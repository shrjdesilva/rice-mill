import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { EnterpriseConfigService } from './enterprise-config.service.js';
import {
  ConvertM09UomDto,
  CreateM09ChangeRequestDto,
  ResolveM09EffectiveDto,
  UpsertM09IntegrationDto,
  UpsertM09NumberingRuleDto,
} from './dto/enterprise-config.dto.js';

@ApiTags('M09 – Enterprise System Configuration')
@ApiBearerAuth()
@Controller('api/v1/m09')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class EnterpriseConfigController {
  constructor(private readonly cfg: EnterpriseConfigService) {}

  @Get('dashboard')
  @RequirePermission('system_admin', 'view')
  async getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.cfg.getDashboard(companyId);
  }

  @Post('defaults/seed')
  @RequirePermission('system_admin', 'manage')
  async seedDefaults(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.cfg.seedDefaults(companyId, userId);
  }

  @Get('effective')
  @RequirePermission('system_admin', 'view')
  async resolveEffective(
    @CurrentUser('companyId') companyId: string,
    @Query() query: ResolveM09EffectiveDto,
  ) {
    return this.cfg.resolveEffectiveValue(companyId, query);
  }

  @Post('changes')
  @RequirePermission('system_admin', 'manage')
  async createChangeRequest(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM09ChangeRequestDto,
  ) {
    return this.cfg.createChangeRequest(companyId, userId, dto);
  }

  @Post('changes/:id/approve')
  @RequirePermission('system_admin', 'manage')
  async approveChange(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cfg.approveChangeRequest(companyId, id, userId);
  }

  @Post('changes/:id/reject')
  @RequirePermission('system_admin', 'manage')
  async rejectChange(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.cfg.rejectChangeRequest(companyId, id, userId, reason || 'Rejected');
  }

  @Post('numbering')
  @RequirePermission('system_admin', 'manage')
  async upsertNumbering(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpsertM09NumberingRuleDto,
  ) {
    return this.cfg.upsertNumberingRule(companyId, userId, dto);
  }

  @Get('numbering/:documentType/preview')
  @RequirePermission('system_admin', 'view')
  async previewNumber(
    @CurrentUser('companyId') companyId: string,
    @Param('documentType') documentType: string,
    @Query('mill_code') millCode?: string,
  ) {
    return this.cfg.previewNextNumber(companyId, documentType, millCode);
  }

  @Post('numbering/:documentType/issue')
  @RequirePermission('system_admin', 'manage')
  async issueNumber(
    @CurrentUser('companyId') companyId: string,
    @Param('documentType') documentType: string,
    @Query('mill_code') millCode?: string,
  ) {
    return this.cfg.issueNextNumber(companyId, documentType, millCode);
  }

  @Post('uom/convert')
  @RequirePermission('system_admin', 'view')
  async convertUom(
    @CurrentUser('companyId') companyId: string,
    @Body() dto: ConvertM09UomDto,
  ) {
    return this.cfg.convertUom(companyId, dto);
  }

  @Post('integrations')
  @RequirePermission('system_admin', 'manage')
  async upsertIntegration(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpsertM09IntegrationDto,
  ) {
    return this.cfg.upsertIntegration(companyId, userId, dto);
  }

  @Post('backups')
  @RequirePermission('system_admin', 'manage')
  async createBackup(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body('scope_label') scopeLabel?: string,
  ) {
    return this.cfg.createBackup(companyId, userId, scopeLabel);
  }
}
