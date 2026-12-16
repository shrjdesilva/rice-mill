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
import { ProcurementEnterpriseService } from './procurement-enterprise.service.js';
import {
  AllocateM13AdvanceDto,
  ConfigureM13PaymentScheduleDto,
  DecideM13DiscrepancyDto,
  ReceiveM13CustomerMillingDto,
  RecordM13FieldVsMillWeightsDto,
  RequestM13FarmerAdvanceDto,
} from './dto/procurement-enterprise.dto.js';

@ApiTags('M13 – Paddy Procurement Enterprise Business Rules')
@ApiBearerAuth()
@Controller('api/v1/m13')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class ProcurementEnterpriseController {
  constructor(private readonly svc: ProcurementEnterpriseService) {}

  @Get('dashboard')
  @RequirePermission('procurement', 'view')
  async getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.svc.getDashboard(companyId);
  }

  @Post('purchases/:id/record-weights')
  @RequirePermission('procurement', 'edit')
  async recordWeights(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordM13FieldVsMillWeightsDto,
  ) {
    return this.svc.recordFieldVsMillWeights(companyId, id, userId, dto);
  }

  @Post('discrepancies/:id/decide')
  @RequirePermission('procurement', 'approve')
  async decideDiscrepancy(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecideM13DiscrepancyDto,
  ) {
    return this.svc.decideDiscrepancy(companyId, id, userId, dto);
  }

  @Post('purchases/:id/payment-schedule')
  @RequirePermission('procurement', 'edit')
  async configurePaymentSchedule(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfigureM13PaymentScheduleDto,
  ) {
    return this.svc.configurePaymentSchedule(companyId, id, userId, dto);
  }

  @Post('advances')
  @RequirePermission('procurement', 'create')
  async requestAdvance(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RequestM13FarmerAdvanceDto,
  ) {
    return this.svc.requestAdvance(companyId, userId, dto);
  }

  @Post('advances/:id/approve')
  @RequirePermission('procurement', 'approve')
  async approveAdvance(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('payment_ref') paymentRef?: string,
  ) {
    return this.svc.approveAdvance(companyId, id, userId, paymentRef);
  }

  @Post('advances/:id/allocate')
  @RequirePermission('procurement', 'edit')
  async allocateAdvance(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AllocateM13AdvanceDto,
  ) {
    return this.svc.allocateAdvance(companyId, id, userId, dto);
  }

  @Post('customer-service-receivings')
  @RequirePermission('procurement', 'create')
  async receiveCustomerMilling(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReceiveM13CustomerMillingDto,
  ) {
    return this.svc.receiveCustomerMillingPaddy(companyId, userId, dto);
  }
}
