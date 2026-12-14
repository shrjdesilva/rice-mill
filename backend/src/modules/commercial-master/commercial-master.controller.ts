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
import { CommercialMasterService } from './commercial-master.service.js';
import {
  CreateRiceProductDto,
  CreateShopDto,
  RecordShopVisitDto,
  ReviewShopDto,
  UpdateShopCreditDto,
} from './dto/commercial-master.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Products, Shops & Field Sales (M28-M30)')
@ApiBearerAuth()
@Controller('api/v1/commercial')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class CommercialMasterController {
  constructor(private readonly service: CommercialMasterService) {}

  @Get('products')
  @RequirePermission('sales', 'view')
  listProducts(@CurrentUser('companyId') companyId: string) {
    return this.service.listProducts(companyId);
  }

  @Post('products')
  @RequirePermission('sales', 'create')
  createProduct(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateRiceProductDto,
  ) {
    return this.service.createProduct(companyId, userId, dto);
  }

  @Get('shops')
  @RequirePermission('sales', 'view')
  listShops(
    @CurrentUser('companyId') companyId: string,
    @Query('territory') territory?: string,
  ) {
    return this.service.listShops(companyId, territory);
  }

  @Post('shops')
  @RequirePermission('sales', 'create')
  createShop(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateShopDto,
  ) {
    return this.service.createShop(companyId, userId, dto);
  }

  @Post('shops/:id/approve')
  @RequirePermission('sales', 'approve')
  approveShop(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReviewShopDto,
  ) {
    return this.service.approveShop(id, companyId, userId, dto.approval_notes);
  }

  @Post('shops/:id/reject')
  @RequirePermission('sales', 'approve')
  rejectShop(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReviewShopDto,
  ) {
    return this.service.rejectShop(id, companyId, userId, dto.approval_notes);
  }

  @Put('shops/:id/credit')
  @RequirePermission('sales', 'approve')
  updateShopCredit(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateShopCreditDto,
  ) {
    return this.service.updateShopCredit(id, companyId, userId, dto);
  }

  @Get('visits')
  @RequirePermission('sales', 'view')
  listVisits(
    @CurrentUser('companyId') companyId: string,
    @Query('shop_id') shopId?: string,
  ) {
    return this.service.listShopVisits(companyId, shopId);
  }

  @Post('visits')
  @RequirePermission('sales', 'create')
  recordVisit(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordShopVisitDto,
  ) {
    return this.service.recordShopVisit(companyId, userId, dto);
  }
}
