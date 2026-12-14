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
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { WarehouseLocationService } from './warehouse-location.service.js';
import {
  CreateWarehouseBinDto,
  CreateWarehouseTransferDto,
  CreateWarehouseZoneDto,
  RecordWarehouseAuditDto,
  RegisterM03WarehouseDto,
} from './dto/warehouse-location.dto.js';

@ApiTags('M03 – Warehouse & Location Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/m03')
export class WarehouseLocationController {
  constructor(private readonly service: WarehouseLocationService) {}

  @Get('dashboard')
  @RequirePermission('warehouse', 'view')
  getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.service.getDashboard(companyId);
  }

  @Post('warehouses')
  @RequirePermission('warehouse', 'create')
  registerWarehouse(
    @Body() dto: RegisterM03WarehouseDto,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.registerWarehouse(companyId, dto);
  }

  @Get('warehouses/:id/profile')
  @RequirePermission('warehouse', 'view')
  getProfile(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.getWarehouseProfile(companyId, id);
  }

  @Post('warehouses/:id/zones')
  @RequirePermission('warehouse', 'zones.manage')
  createZone(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateWarehouseZoneDto,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.createZone(companyId, id, dto);
  }

  @Post('warehouses/:id/bins')
  @RequirePermission('warehouse', 'bins.manage')
  createBin(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateWarehouseBinDto,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.createBin(companyId, id, dto);
  }

  @Post('transfers')
  @RequirePermission('warehouse', 'transfer.create')
  createTransfer(
    @Body() dto: CreateWarehouseTransferDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createTransfer(companyId, dto, userId);
  }

  @Post('transfers/:id/approve')
  @RequirePermission('warehouse', 'transfer.approve')
  approveTransfer(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.approveTransfer(companyId, id, userId);
  }

  @Post('warehouses/:id/audits')
  @RequirePermission('warehouse', 'audit.manage')
  recordAudit(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RecordWarehouseAuditDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.recordAudit(companyId, id, dto, userId);
  }
}
