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
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { WeighbridgeHardwareService } from './weighbridge-hardware.service.js';
import {
  BatchOfflineSyncDto,
  CaptureM14WeightDto,
  ConnectorHeartbeatDto,
  CreateM14CalibrationDto,
  CreateM14SessionDto,
  RecordM14RawDiagnosticDto,
  RegisterM14ConnectorDto,
} from './dto/weighbridge-hardware.dto.js';

@ApiTags('M14 – Weighbridge & XK315A Hardware Integration')
@ApiBearerAuth()
@Controller('api/v1/m14')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class WeighbridgeHardwareController {
  constructor(private readonly wb: WeighbridgeHardwareService) {}

  @Get('dashboard')
  @RequirePermission('procurement', 'view')
  async getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.wb.getDashboard(companyId);
  }

  @Post('connectors')
  @RequirePermission('procurement', 'create')
  async registerConnector(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RegisterM14ConnectorDto,
  ) {
    return this.wb.registerConnector(companyId, userId, dto);
  }

  @Post('connectors/:id/heartbeat')
  @RequirePermission('procurement', 'edit')
  async heartbeat(
    @CurrentUser('companyId') companyId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConnectorHeartbeatDto,
  ) {
    return this.wb.heartbeatConnector(companyId, id, dto);
  }

  @Post('diagnostics/sample')
  @RequirePermission('procurement', 'create')
  async recordDiagnosticSample(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordM14RawDiagnosticDto,
  ) {
    return this.wb.recordRawDiagnosticSample(companyId, userId, dto);
  }

  @Post('sessions')
  @RequirePermission('procurement', 'create')
  async createSession(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM14SessionDto,
  ) {
    return this.wb.createSession(companyId, userId, dto);
  }

  @Post('sessions/:id/capture-gross')
  @RequirePermission('procurement', 'edit')
  async captureGross(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CaptureM14WeightDto,
  ) {
    return this.wb.captureGross(companyId, id, userId, dto);
  }

  @Post('sessions/:id/capture-tare')
  @RequirePermission('procurement', 'edit')
  async captureTare(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CaptureM14WeightDto,
  ) {
    return this.wb.captureTareAndComplete(companyId, id, userId, dto);
  }

  @Post('sessions/:id/reweigh')
  @RequirePermission('procurement', 'create')
  async reweigh(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.wb.reweighSession(companyId, id, userId, reason);
  }

  @Post('offline-sync')
  @RequirePermission('procurement', 'create')
  async offlineSync(
    @CurrentUser('companyId') companyId: string,
    @Body() dto: BatchOfflineSyncDto,
  ) {
    return this.wb.ingestOfflineSyncBatch(companyId, dto);
  }

  @Post('calibrations')
  @RequirePermission('procurement', 'create')
  async createCalibration(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM14CalibrationDto,
  ) {
    return this.wb.createCalibration(companyId, userId, dto);
  }

  @Post('tickets/:id/reprint')
  @RequirePermission('procurement', 'view')
  async reprintTicket(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.wb.logTicketReprint(companyId, id, userId, reason);
  }
}
