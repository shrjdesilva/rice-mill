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
import { SalesCreditService } from './sales-credit.service.js';
import {
  AllocateReceiptDto,
  ApproveCreditExceptionDto,
  BounceChequeDto,
  ConfirmPodDto,
  CreateDeliveryDto,
  CreateSalesOrderDto,
  CreateShopReturnDto,
  InspectAndCreditReturnDto,
  RecordCustomerReceiptDto,
} from './dto/sales-credit.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Sales, Deliveries, Returns & Credit (M31-M35)')
@ApiBearerAuth()
@Controller('api/v1/sales-credit')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class SalesCreditController {
  constructor(private readonly service: SalesCreditService) {}

  // Orders
  @Get('orders')
  @RequirePermission('sales', 'view')
  listOrders(@CurrentUser('companyId') companyId: string) {
    return this.service.listOrders(companyId);
  }

  @Post('orders')
  @RequirePermission('sales', 'create')
  createOrder(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateSalesOrderDto,
  ) {
    return this.service.createOrder(companyId, userId, dto);
  }

  @Post('orders/:id/approve-credit')
  @RequirePermission('sales', 'approve')
  approveCreditException(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ApproveCreditExceptionDto,
  ) {
    return this.service.approveCreditException(id, companyId, userId, dto.notes);
  }

  // Invoices
  @Get('invoices')
  @RequirePermission('sales', 'view')
  listInvoices(
    @CurrentUser('companyId') companyId: string,
    @Query('shop_id') shopId?: string,
  ) {
    return this.service.listInvoices(companyId, shopId);
  }

  @Post('orders/:id/invoice')
  @RequirePermission('sales', 'create')
  createInvoiceFromOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.createInvoiceFromOrder(id, companyId, userId);
  }

  // Deliveries
  @Get('deliveries')
  @RequirePermission('sales', 'view')
  listDeliveries(@CurrentUser('companyId') companyId: string) {
    return this.service.listDeliveries(companyId);
  }

  @Post('deliveries')
  @RequirePermission('sales', 'create')
  createDelivery(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateDeliveryDto,
  ) {
    return this.service.createDelivery(companyId, userId, dto);
  }

  @Post('deliveries/:id/pod')
  @RequirePermission('sales', 'edit')
  confirmPod(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ConfirmPodDto,
  ) {
    return this.service.confirmDeliveryPod(id, companyId, userId, dto.pod_receiver_name);
  }

  // Returns & Stock Rotation (M34)
  @Get('returns')
  @RequirePermission('sales', 'view')
  listReturns(@CurrentUser('companyId') companyId: string) {
    return this.service.listReturns(companyId);
  }

  @Post('returns')
  @RequirePermission('sales', 'create')
  createReturn(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateShopReturnDto,
  ) {
    return this.service.createReturnRequest(companyId, userId, dto);
  }

  @Post('returns/:id/quarantine')
  @RequirePermission('sales', 'edit')
  quarantineReturn(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.authorizeAndQuarantineReturn(id, companyId, userId);
  }

  @Post('returns/:id/credit-note')
  @RequirePermission('sales', 'approve')
  issueCreditNote(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: InspectAndCreditReturnDto,
  ) {
    return this.service.inspectReturnAndIssueCreditNote(id, companyId, userId, dto);
  }

  // Receipts, Bill-to-Bill & Bounced Cheque (M35)
  @Get('receipts')
  @RequirePermission('sales', 'view')
  listReceipts(
    @CurrentUser('companyId') companyId: string,
    @Query('shop_id') shopId?: string,
  ) {
    return this.service.listReceipts(companyId, shopId);
  }

  @Post('receipts')
  @RequirePermission('sales', 'create')
  recordReceipt(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: RecordCustomerReceiptDto,
  ) {
    return this.service.recordReceipt(companyId, userId, dto);
  }

  @Post('receipts/:id/allocate')
  @RequirePermission('finance', 'post')
  allocateReceipt(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: AllocateReceiptDto,
  ) {
    return this.service.allocateReceipt(id, companyId, userId, dto);
  }

  @Post('receipts/:id/bounce')
  @RequirePermission('finance', 'approve')
  bounceCheque(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: BounceChequeDto,
  ) {
    return this.service.bounceChequeReceipt(id, companyId, userId, dto.bounced_reason);
  }

  @Get('shops/:shopId/ledger')
  @RequirePermission('sales', 'view')
  getCustomerLedger(
    @Param('shopId', ParseUUIDPipe) shopId: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.service.getCustomerLedger(companyId, shopId);
  }
}
