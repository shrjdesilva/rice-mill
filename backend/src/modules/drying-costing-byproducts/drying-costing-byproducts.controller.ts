import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DryingCostingByProductsService } from './drying-costing-byproducts.service.js';
import {
  CompleteDryingBatchDto,
  CreateByProductLotDto,
  CreateDryingBatchDto,
  DispatchByProductDto,
  UpsertProductionBatchCostDto,
} from './dto/drying-costing-byproducts.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Drying, Production Costing & By-Products (M19, M20, M23)')
@ApiBearerAuth()
@Controller('api/v1/drying-costing-byproducts')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class DryingCostingByProductsController {
  constructor(private readonly service: DryingCostingByProductsService) {}

  // M19 Drying
  @Get('drying-batches')
  @RequirePermission('production', 'view')
  listDryingBatches(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.service.listDryingBatches(companyId, millId);
  }

  @Post('drying-batches')
  @RequirePermission('production', 'create')
  createDryingBatch(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateDryingBatchDto,
  ) {
    return this.service.createDryingBatch(companyId, userId, dto);
  }

  @Post('drying-batches/:id/complete')
  @RequirePermission('production', 'edit')
  completeDryingBatch(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CompleteDryingBatchDto,
  ) {
    return this.service.completeDryingBatch(id, companyId, userId, dto);
  }

  // M20 Production Costing
  @Get('batch-costs')
  @RequirePermission('production', 'view')
  listBatchCosts(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.service.listBatchCosts(companyId, millId);
  }

  @Put('batch-costs')
  @RequirePermission('production', 'edit')
  upsertBatchCost(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpsertProductionBatchCostDto,
  ) {
    return this.service.upsertBatchCost(companyId, userId, dto);
  }

  // M23 By-Products
  @Get('byproducts')
  @RequirePermission('inventory', 'view')
  listByProducts(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
    @Query('ownership_type') ownershipType?: string,
  ) {
    return this.service.listByProductLots(companyId, millId, ownershipType);
  }

  @Post('byproducts')
  @RequirePermission('inventory', 'create')
  createByProduct(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateByProductLotDto,
  ) {
    return this.service.createByProductLot(companyId, userId, dto);
  }

  @Post('byproducts/:id/dispatch')
  @RequirePermission('inventory', 'edit')
  dispatchByProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: DispatchByProductDto,
  ) {
    return this.service.dispatchByProduct(id, companyId, userId, dto);
  }
}
