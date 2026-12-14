import { Body, Controller, Get, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SystemConfigService } from './system-config.service.js';
import {
  ListSystemConfigDto,
  UpsertSystemConfigDto,
} from './dto/system-config.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('System Configuration')
@ApiBearerAuth()
@Controller('api/v1/system-config')
@UseGuards(JwtAuthGuard, PermissionGuard)
@RequirePermission('system_admin', 'view')
export class SystemConfigController {
  constructor(private readonly systemConfigService: SystemConfigService) {}

  @Get()
  async listConfigs(
    @CurrentUser('companyId') companyId: string,
    @Query() query: ListSystemConfigDto,
  ) {
    return this.systemConfigService.listConfigs(companyId, query);
  }

  @Put()
  async upsertConfig(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpsertSystemConfigDto,
  ) {
    return this.systemConfigService.upsertConfig(companyId, userId, dto);
  }

  @Post('seed-defaults')
  async seedDefaults(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.systemConfigService.seedDefaults(companyId, userId);
  }
}
