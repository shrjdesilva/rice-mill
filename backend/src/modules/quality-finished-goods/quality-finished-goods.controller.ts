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
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { UserMillScopeGuard } from '../auth/guards/user-mill-scope.guard.js';
import {
  CreateFinishedGoodsLotDto,
  CreatePackagingRunDto,
  RecordQualityInspectionDto,
} from './dto/quality-finished-goods.dto.js';
import {
  FinishedGoodsStatus,
} from './entities/quality-finished-goods.entity.js';
import { QualityFinishedGoodsService } from './quality-finished-goods.service.js';

@ApiTags('Quality & Finished Goods')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard, UserMillScopeGuard)
@Controller('api/v1/quality-finished-goods')
export class QualityFinishedGoodsController {
  constructor(private readonly service: QualityFinishedGoodsService) {}

  @Post('lots')
  @RequirePermission('finished_goods', 'create')
  async createFinishedGoodsLot(
    @Body() dto: CreateFinishedGoodsLotDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createFinishedGoodsLot(dto, companyId, userId);
  }

  @Get('lots')
  @RequirePermission('finished_goods', 'view')
  async listFinishedGoodsLots(
    @CurrentUser('companyId') companyId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('mill_id') millId?: string,
    @Query('status') status?: FinishedGoodsStatus,
  ) {
    return this.service.listFinishedGoodsLots(companyId, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      mill_id: millId,
      status,
    });
  }

  @Get('lots/:id')
  @RequirePermission('finished_goods', 'view')
  async getFinishedGoodsLot(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.getFinishedGoodsLot(id, companyId);
  }

  @Post('lots/:id/inspections')
  @RequirePermission('quality', 'approve')
  async recordInspectionDecision(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RecordQualityInspectionDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.recordInspectionDecision(id, dto, companyId, userId);
  }

  @Post('packaging-runs')
  @RequirePermission('finished_goods', 'create')
  async createPackagingRun(
    @Body() dto: CreatePackagingRunDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createPackagingRun(dto, companyId, userId);
  }

  @Get('packaging-runs')
  @RequirePermission('finished_goods', 'view')
  async listPackagingRuns(
    @CurrentUser('companyId') companyId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.service.listPackagingRuns(companyId, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      mill_id: millId,
    });
  }
}
