import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { TransportFleetService } from './transport-fleet.service.js';
import {
  AddM15TripExpenseDto,
  AllocateM15CostDto,
  CloseM15TripDto,
  ConfirmTripStopDto,
  CreateM15ContractorDto,
  CreateM15MaintenanceDto,
  CreateM15TransportRequestDto,
  DispatchM15TripDto,
  RecordM15FuelDto,
  ReleaseM15MaintenanceDto,
  UpdateDriverComplianceDto,
  UpdateVehicleComplianceDto,
} from './dto/transport-fleet.dto.js';

@ApiTags('M15 – Transport & Fleet Management')
@ApiBearerAuth()
@Controller('api/v1/m15')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class TransportFleetController {
  constructor(private readonly fleet: TransportFleetService) {}

  @Get('dashboard')
  @RequirePermission('procurement', 'view')
  async getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.fleet.getDashboard(companyId);
  }

  @Post('contractors')
  @RequirePermission('procurement', 'create')
  async createContractor(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM15ContractorDto,
  ) {
    return this.fleet.createContractor(companyId, userId, dto);
  }

  @Patch('vehicles/:id/compliance')
  @RequirePermission('procurement', 'edit')
  async updateVehicleCompliance(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleComplianceDto,
  ) {
    return this.fleet.updateVehicleCompliance(companyId, userId, id, dto);
  }

  @Patch('drivers/:id/compliance')
  @RequirePermission('procurement', 'edit')
  async updateDriverCompliance(
    @CurrentUser('companyId') companyId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDriverComplianceDto,
  ) {
    return this.fleet.updateDriverCompliance(companyId, id, dto);
  }

  @Post('requests')
  @RequirePermission('procurement', 'create')
  async createTransportRequest(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM15TransportRequestDto,
  ) {
    return this.fleet.createTransportRequest(companyId, userId, dto);
  }

  @Post('trips/dispatch')
  @RequirePermission('procurement', 'create')
  async dispatchTrip(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: DispatchM15TripDto,
  ) {
    return this.fleet.dispatchTrip(companyId, userId, dto);
  }

  @Post('stops/:id/confirm')
  @RequirePermission('procurement', 'edit')
  async confirmTripStop(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmTripStopDto,
  ) {
    return this.fleet.confirmTripStop(companyId, userId, id, dto);
  }

  @Post('fuel')
  @RequirePermission('procurement', 'create')
  async recordFuel(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordM15FuelDto,
  ) {
    return this.fleet.recordFuelTransaction(companyId, userId, dto);
  }

  @Post('maintenance')
  @RequirePermission('procurement', 'create')
  async createMaintenance(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM15MaintenanceDto,
  ) {
    return this.fleet.createMaintenanceOrder(companyId, userId, dto);
  }

  @Post('maintenance/:id/release')
  @RequirePermission('procurement', 'approve')
  async releaseMaintenance(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReleaseM15MaintenanceDto,
  ) {
    return this.fleet.releaseVehicleFromMaintenance(companyId, userId, id, dto);
  }

  @Post('trips/:id/expenses')
  @RequirePermission('procurement', 'create')
  async addTripExpense(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddM15TripExpenseDto,
  ) {
    return this.fleet.addTripExpense(companyId, userId, id, dto);
  }

  @Post('trips/:id/allocations')
  @RequirePermission('procurement', 'approve')
  async allocateTripCost(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AllocateM15CostDto,
  ) {
    return this.fleet.allocateTripCost(companyId, userId, id, dto);
  }

  @Post('trips/:id/close')
  @RequirePermission('procurement', 'edit')
  async closeTrip(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CloseM15TripDto,
  ) {
    return this.fleet.closeTrip(companyId, userId, id, dto);
  }
}
