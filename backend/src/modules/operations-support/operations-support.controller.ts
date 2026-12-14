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
import { OperationsSupportService } from './operations-support.service.js';
import {
  CompleteWorkOrderDto,
  CreateMachineDto,
  CreateSupplierDto,
  CreateSupplierPoDto,
  CreateWorkOrderDto,
  RecordUtilityLogDto,
  ThreeWayMatchPoDto,
} from './dto/operations-support.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Suppliers, Maintenance & Utilities (M17, M26, M27)')
@ApiBearerAuth()
@Controller('api/v1/operations-support')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class OperationsSupportController {
  constructor(private readonly service: OperationsSupportService) {}

  // Suppliers & PO (M17)
  @Get('suppliers')
  @RequirePermission('procurement', 'view')
  listSuppliers(@CurrentUser('companyId') companyId: string) {
    return this.service.listSuppliers(companyId);
  }

  @Post('suppliers')
  @RequirePermission('procurement', 'create')
  createSupplier(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateSupplierDto,
  ) {
    return this.service.createSupplier(companyId, userId, dto);
  }

  @Get('purchase-orders')
  @RequirePermission('procurement', 'view')
  listPos(@CurrentUser('companyId') companyId: string) {
    return this.service.listPurchaseOrders(companyId);
  }

  @Post('purchase-orders')
  @RequirePermission('procurement', 'create')
  createPo(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateSupplierPoDto,
  ) {
    return this.service.createPurchaseOrder(companyId, userId, dto);
  }

  @Post('purchase-orders/:id/approve')
  @RequirePermission('procurement', 'approve')
  approvePo(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.approvePurchaseOrder(id, companyId, userId);
  }

  @Post('purchase-orders/:id/three-way-match')
  @RequirePermission('finance', 'post')
  threeWayMatch(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ThreeWayMatchPoDto,
  ) {
    return this.service.recordThreeWayMatch(id, companyId, userId, dto);
  }

  // Maintenance (M26)
  @Get('machines')
  @RequirePermission('production', 'view')
  listMachines(@CurrentUser('companyId') companyId: string) {
    return this.service.listMachines(companyId);
  }

  @Post('machines')
  @RequirePermission('production', 'create')
  createMachine(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateMachineDto,
  ) {
    return this.service.createMachine(companyId, userId, dto);
  }

  @Get('work-orders')
  @RequirePermission('production', 'view')
  listWorkOrders(@CurrentUser('companyId') companyId: string) {
    return this.service.listWorkOrders(companyId);
  }

  @Post('work-orders')
  @RequirePermission('production', 'create')
  createWorkOrder(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateWorkOrderDto,
  ) {
    return this.service.createWorkOrder(companyId, userId, dto);
  }

  @Post('work-orders/:id/complete')
  @RequirePermission('production', 'edit')
  completeWorkOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CompleteWorkOrderDto,
  ) {
    return this.service.completeWorkOrder(id, companyId, userId, dto);
  }

  // Utilities (M27)
  @Get('utilities')
  @RequirePermission('production', 'view')
  listUtilities(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.service.listUtilityLogs(companyId, millId);
  }

  @Post('utilities')
  @RequirePermission('production', 'create')
  recordUtility(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordUtilityLogDto,
  ) {
    return this.service.recordUtilityLog(companyId, userId, dto);
  }
}
