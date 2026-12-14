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
import { ProcurementService } from './procurement.service.js';
import {
  CompleteTareWeightDto,
  CreateDriverDto,
  CreatePaddyPurchaseDto,
  CreateTransportTripDto,
  CreateVehicleDto,
  CreateWeighbridgeDeviceDto,
  CreateWeighbridgeTicketDto,
  ReviewPurchaseDto,
  VoidWeighbridgeTicketDto,
} from './dto/procurement.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Procurement, Weighbridge & Fleet (M13-M15)')
@ApiBearerAuth()
@Controller('api/v1/procurement')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class ProcurementController {
  constructor(private readonly procurementService: ProcurementService) {}

  // Fleet & Transport (M15)
  @Get('vehicles')
  @RequirePermission('procurement', 'view')
  listVehicles(@CurrentUser('companyId') companyId: string) {
    return this.procurementService.listVehicles(companyId);
  }

  @Post('vehicles')
  @RequirePermission('procurement', 'create')
  createVehicle(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateVehicleDto,
  ) {
    return this.procurementService.createVehicle(companyId, userId, dto);
  }

  @Get('drivers')
  @RequirePermission('procurement', 'view')
  listDrivers(@CurrentUser('companyId') companyId: string) {
    return this.procurementService.listDrivers(companyId);
  }

  @Post('drivers')
  @RequirePermission('procurement', 'create')
  createDriver(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateDriverDto,
  ) {
    return this.procurementService.createDriver(companyId, userId, dto);
  }

  @Get('trips')
  @RequirePermission('procurement', 'view')
  listTrips(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.procurementService.listTrips(companyId, millId);
  }

  @Post('trips')
  @RequirePermission('procurement', 'create')
  createTrip(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateTransportTripDto,
  ) {
    return this.procurementService.createTrip(companyId, userId, dto);
  }

  // Weighbridge (M14)
  @Get('weighbridge/devices')
  @RequirePermission('procurement', 'view')
  listWeighbridgeDevices(@CurrentUser('companyId') companyId: string) {
    return this.procurementService.listWeighbridgeDevices(companyId);
  }

  @Post('weighbridge/devices')
  @RequirePermission('procurement', 'create')
  createWeighbridgeDevice(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateWeighbridgeDeviceDto,
  ) {
    return this.procurementService.createWeighbridgeDevice(companyId, userId, dto);
  }

  @Get('weighbridge/tickets')
  @RequirePermission('procurement', 'view')
  listWeighbridgeTickets(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
  ) {
    return this.procurementService.listWeighbridgeTickets(companyId, millId);
  }

  @Post('weighbridge/tickets')
  @RequirePermission('procurement', 'create')
  createWeighbridgeTicket(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateWeighbridgeTicketDto,
  ) {
    return this.procurementService.createWeighbridgeTicket(companyId, userId, dto);
  }

  @Post('weighbridge/tickets/:id/complete-tare')
  @RequirePermission('procurement', 'edit')
  completeTicketTare(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CompleteTareWeightDto,
  ) {
    return this.procurementService.completeTicketTare(id, companyId, userId, dto);
  }

  @Post('weighbridge/tickets/:id/verify')
  @RequirePermission('procurement', 'verify')
  verifyTicket(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.procurementService.verifyWeighbridgeTicket(id, companyId, userId);
  }

  @Post('weighbridge/tickets/:id/void')
  @RequirePermission('procurement', 'approve')
  voidTicket(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: VoidWeighbridgeTicketDto,
  ) {
    return this.procurementService.voidWeighbridgeTicket(id, companyId, userId, dto.void_reason);
  }

  // Paddy Procurement (M13)
  @Get('purchases')
  @RequirePermission('procurement', 'view')
  listPurchases(
    @CurrentUser('companyId') companyId: string,
    @Query('mill_id') millId?: string,
    @Query('status') status?: string,
  ) {
    return this.procurementService.listPurchases(companyId, millId, status);
  }

  @Post('purchases')
  @RequirePermission('procurement', 'create')
  createPurchase(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreatePaddyPurchaseDto,
  ) {
    return this.procurementService.createPurchase(companyId, userId, dto);
  }

  @Post('purchases/:id/approve')
  @RequirePermission('procurement', 'approve')
  approvePurchase(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReviewPurchaseDto,
  ) {
    return this.procurementService.approvePurchase(id, companyId, userId, dto.approval_notes);
  }

  @Post('purchases/:id/reject')
  @RequirePermission('procurement', 'approve')
  rejectPurchase(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReviewPurchaseDto,
  ) {
    return this.procurementService.rejectPurchase(id, companyId, userId, dto.approval_notes);
  }
}
