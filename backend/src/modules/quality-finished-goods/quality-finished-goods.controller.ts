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
  ApprovePackingOrderDto,
  CreateBagDesignDto,
  CreateBagSizeDto,
  CreatePackagingMaterialDto,
  CreatePackingOrderDto,
  CreateRepackingOrderDto,
  RecordMaterialMovementDto,
  RecordPackingOutputDto,
  RecordWeightCheckDto,
} from './dto/advanced-packaging.dto.js';
import {
  FinishedGoodsStatus,
} from './entities/quality-finished-goods.entity.js';
import { QualityFinishedGoodsService } from './quality-finished-goods.service.js';
import { AdvancedPackagingService } from './advanced-packaging.service.js';

@ApiTags('Quality & Finished Goods (M22, M24)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard, UserMillScopeGuard)
@Controller('api/v1/quality-finished-goods')
export class QualityFinishedGoodsController {
  constructor(
    private readonly service: QualityFinishedGoodsService,
    private readonly advancedPackaging: AdvancedPackagingService,
  ) {}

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

  // ==================== M24 Advanced Packaging: Bag Sizes ====================

  @Get('packaging/bag-sizes')
  @RequirePermission('finished_goods', 'view')
  listBagSizes(@CurrentUser('companyId') companyId: string) {
    return this.advancedPackaging.listBagSizes(companyId);
  }

  @Post('packaging/bag-sizes/seed-defaults')
  @RequirePermission('finished_goods', 'create')
  seedDefaultBagSizes(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.seedDefaultBagSizes(companyId, userId);
  }

  @Post('packaging/bag-sizes')
  @RequirePermission('finished_goods', 'create')
  createBagSize(
    @Body() dto: CreateBagSizeDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.createBagSize(companyId, userId, dto);
  }

  // ==================== M24 Advanced Packaging: Bag Designs ====================

  @Get('packaging/bag-designs')
  @RequirePermission('finished_goods', 'view')
  listBagDesigns(@CurrentUser('companyId') companyId: string) {
    return this.advancedPackaging.listBagDesigns(companyId);
  }

  @Post('packaging/bag-designs')
  @RequirePermission('finished_goods', 'create')
  createBagDesign(
    @Body() dto: CreateBagDesignDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.createBagDesign(companyId, userId, dto);
  }

  // ==================== M24 Advanced Packaging: Material Inventory ====================

  @Get('packaging/materials')
  @RequirePermission('finished_goods', 'view')
  listMaterials(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.advancedPackaging.listMaterials(companyId, millId);
  }

  @Post('packaging/materials')
  @RequirePermission('finished_goods', 'create')
  createMaterial(
    @Body() dto: CreatePackagingMaterialDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.createMaterial(companyId, userId, dto);
  }

  @Post('packaging/materials/:id/movements')
  @RequirePermission('finished_goods', 'create')
  recordMaterialMovement(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RecordMaterialMovementDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.recordMaterialMovement(companyId, id, userId, dto);
  }

  // ==================== M24 Advanced Packaging: Packing Orders & Weight QC ====================

  @Get('packaging/orders')
  @RequirePermission('finished_goods', 'view')
  listPackingOrders(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.advancedPackaging.listPackingOrders(companyId, millId);
  }

  @Post('packaging/orders')
  @RequirePermission('finished_goods', 'create')
  createPackingOrder(
    @Body() dto: CreatePackingOrderDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.createPackingOrder(companyId, userId, dto);
  }

  @Post('packaging/orders/:id/output')
  @RequirePermission('finished_goods', 'create')
  recordPackingOutput(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RecordPackingOutputDto,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.advancedPackaging.recordPackingOutput(companyId, id, dto);
  }

  @Get('packaging/orders/:id/weight-checks')
  @RequirePermission('finished_goods', 'view')
  listWeightChecks(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.advancedPackaging.listWeightChecks(companyId, id);
  }

  @Post('packaging/orders/:id/weight-checks')
  @RequirePermission('finished_goods', 'create')
  recordWeightCheck(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RecordWeightCheckDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.recordWeightCheck(companyId, id, userId, dto);
  }

  @Post('packaging/orders/:id/approve')
  @RequirePermission('quality', 'approve')
  approvePackingOrder(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ApprovePackingOrderDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.approvePackingOrder(companyId, id, userId, dto);
  }

  // ==================== M24 Advanced Packaging: Repacking & Reports ====================

  @Get('packaging/repacking')
  @RequirePermission('finished_goods', 'view')
  listRepackingOrders(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.advancedPackaging.listRepackingOrders(companyId, millId);
  }

  @Post('packaging/repacking')
  @RequirePermission('quality', 'approve')
  createRepackingOrder(
    @Body() dto: CreateRepackingOrderDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.advancedPackaging.createRepackingOrder(companyId, userId, dto);
  }

  @Get('packaging/reports')
  @RequirePermission('finished_goods', 'view')
  getPackagingReports(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.advancedPackaging.getPackagingReports(companyId, millId);
  }
}
