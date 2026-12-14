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
import { FarmerSettlementService } from './farmer-settlement.service.js';
import {
  AllocateFarmerPaymentDto,
  CreateFarmerPaymentDto,
  ReverseFarmerPaymentDto,
  ReviewFarmerPaymentDto,
} from './dto/farmer-settlement.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Farmer Payments & Settlements (M16)')
@ApiBearerAuth()
@Controller('api/v1/farmer-settlements')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class FarmerSettlementController {
  constructor(private readonly settlementService: FarmerSettlementService) {}

  @Get('payments')
  @RequirePermission('procurement', 'view')
  listPayments(
    @CurrentUser('companyId') companyId: string,
    @Query('farmer_id') farmerId?: string,
    @Query('status') status?: string,
  ) {
    return this.settlementService.listPayments(companyId, farmerId, status);
  }

  @Post('payments')
  @RequirePermission('procurement', 'create')
  createPayment(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateFarmerPaymentDto,
  ) {
    return this.settlementService.createPayment(companyId, userId, dto);
  }

  @Post('payments/:id/approve')
  @RequirePermission('finance', 'approve')
  approvePayment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReviewFarmerPaymentDto,
  ) {
    return this.settlementService.approvePayment(id, companyId, userId, dto.approval_notes);
  }

  @Post('payments/:id/reject')
  @RequirePermission('finance', 'approve')
  rejectPayment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReviewFarmerPaymentDto,
  ) {
    return this.settlementService.rejectPayment(id, companyId, userId, dto.approval_notes);
  }

  @Post('payments/:id/allocate')
  @RequirePermission('finance', 'post')
  allocatePayment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: AllocateFarmerPaymentDto,
  ) {
    return this.settlementService.allocatePayment(id, companyId, userId, dto);
  }

  @Post('payments/:id/reverse')
  @RequirePermission('finance', 'approve')
  reversePayment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReverseFarmerPaymentDto,
  ) {
    return this.settlementService.reversePayment(id, companyId, userId, dto.reason);
  }

  @Get('farmers/:farmerId/ledger')
  @RequirePermission('procurement', 'view')
  getFarmerLedger(
    @Param('farmerId', ParseUUIDPipe) farmerId: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.settlementService.getFarmerLedger(companyId, farmerId);
  }
}
