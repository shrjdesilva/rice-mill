import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { UserMillScopeGuard } from '../auth/guards/user-mill-scope.guard.js';
import { InventoryProductionService } from './inventory-production.service.js';
import {
  CreatePaddyLotDto,
  UpdatePaddyLotStatusDto,
  CreateStockMovementDto,
  ReverseStockMovementDto,
  CreateProductionBatchDto,
  UpdateBatchStatusDto,
  RecordProductionOutputsDto,
  ReviewVarianceDto,
} from './dto/inventory-production.dto.js';
import {
  OwnershipType,
  PaddyLotStatus,
  BatchType,
  BatchStatus,
} from './entities/inventory-production.entity.js';

@ApiTags('Inventory & Production')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard, UserMillScopeGuard)
@Controller('api/v1/inventory-production')
export class InventoryProductionController {
  constructor(private readonly service: InventoryProductionService) {}

  @Get('summary')
  @RequirePermission('inventory', 'view')
  async getSummary(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId: string,
  ) {
    return this.service.getInventorySummary(companyId, millId);
  }

  // ==================== PADDY LOTS ====================

  @Post('paddy-lots')
  @RequirePermission('inventory', 'create')
  async createPaddyLot(
    @Body() dto: CreatePaddyLotDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createPaddyLot(dto, companyId, userId);
  }

  @Get('paddy-lots')
  @RequirePermission('inventory', 'view')
  async listPaddyLots(
    @CurrentUser('companyId') companyId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('ownership_type') ownershipType?: OwnershipType,
    @Query('mill_id') millId?: string,
    @Query('status') status?: PaddyLotStatus,
  ) {
    return this.service.listPaddyLots(companyId, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      ownership_type: ownershipType,
      mill_id: millId,
      status,
    });
  }

  @Get('paddy-lots/:id')
  @RequirePermission('inventory', 'view')
  async getPaddyLot(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.getPaddyLotById(id, companyId);
  }

  @Put('paddy-lots/:id/status')
  @RequirePermission('inventory', 'edit')
  async updatePaddyLotStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaddyLotStatusDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.updatePaddyLotStatus(id, dto, companyId, userId);
  }

  // ==================== STOCK MOVEMENTS (IMMUTABLE LEDGER) ====================

  @Post('stock-movements')
  @RequirePermission('inventory', 'create')
  async recordStockMovement(
    @Body() dto: CreateStockMovementDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.recordStockMovement(dto, companyId, userId);
  }

  @Post('stock-movements/:id/reverse')
  @RequirePermission('inventory', 'verify')
  async reverseStockMovement(
    @Param('id') id: string,
    @Body() dto: ReverseStockMovementDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.reverseStockMovement(id, dto, companyId, userId);
  }

  @Get('stock-movements')
  @RequirePermission('inventory', 'view')
  async getStockLedger(
    @CurrentUser('companyId') companyId: string,
    @Query('paddy_lot_id') paddyLotId?: string,
    @Query('mill_id') millId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.getStockLedger(companyId, {
      paddy_lot_id: paddyLotId,
      mill_id: millId,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  // ==================== PRODUCTION BATCHES & VARIANCE ====================

  @Post('production-batches')
  @RequirePermission('production', 'create')
  async createProductionBatch(
    @Body() dto: CreateProductionBatchDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createProductionBatch(dto, companyId, userId);
  }

  @Get('production-batches')
  @RequirePermission('production', 'view')
  async listProductionBatches(
    @CurrentUser('companyId') companyId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('batch_type') batchType?: BatchType,
    @Query('status') status?: BatchStatus,
    @Query('mill_id') millId?: string,
  ) {
    return this.service.listProductionBatches(companyId, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      batch_type: batchType,
      status,
      mill_id: millId,
    });
  }

  @Get('production-batches/:id')
  @RequirePermission('production', 'view')
  async getProductionBatch(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.getProductionBatchById(id, companyId);
  }

  @Put('production-batches/:id/status')
  @RequirePermission('production', 'edit')
  async updateBatchStatus(
    @Param('id') id: string,
    @Body() dto: UpdateBatchStatusDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.updateBatchStatus(id, dto, companyId, userId);
  }

  @Post('production-batches/:id/outputs')
  @RequirePermission('production', 'edit')
  async recordProductionOutputs(
    @Param('id') id: string,
    @Body() dto: RecordProductionOutputsDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.recordProductionOutputs(id, dto, companyId, userId);
  }

  @Post('production-batches/:id/variance/review')
  @RequirePermission('production', 'approve')
  async reviewVariance(
    @Param('id') id: string,
    @Body() dto: ReviewVarianceDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.reviewVariance(id, dto, companyId, userId);
  }
}
