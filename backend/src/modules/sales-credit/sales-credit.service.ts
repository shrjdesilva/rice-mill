import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import {
  CustomerReceiptAllocationEntity,
  CustomerReceiptEntity,
  DeliveryEntity,
  SalesInvoiceEntity,
  SalesOrderEntity,
  ShopReturnEntity,
} from './entities/sales-credit.entity.js';
import {
  AllocateReceiptDto,
  CreateDeliveryDto,
  CreateSalesOrderDto,
  CreateShopReturnDto,
  InspectAndCreditReturnDto,
  RecordCustomerReceiptDto,
} from './dto/sales-credit.dto.js';
import {
  RiceProductEntity,
  ShopEntity,
} from '../commercial-master/entities/commercial-master.entity.js';
import { AuditService } from '../audit/audit.service.js';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class SalesCreditService {
  constructor(
    @InjectRepository(SalesOrderEntity)
    private readonly orderRepository: Repository<SalesOrderEntity>,
    @InjectRepository(SalesInvoiceEntity)
    private readonly invoiceRepository: Repository<SalesInvoiceEntity>,
    @InjectRepository(DeliveryEntity)
    private readonly deliveryRepository: Repository<DeliveryEntity>,
    @InjectRepository(ShopReturnEntity)
    private readonly returnRepository: Repository<ShopReturnEntity>,
    @InjectRepository(CustomerReceiptEntity)
    private readonly receiptRepository: Repository<CustomerReceiptEntity>,
    @InjectRepository(CustomerReceiptAllocationEntity)
    private readonly allocationRepository: Repository<CustomerReceiptAllocationEntity>,
    @InjectRepository(ShopEntity)
    private readonly shopRepository: Repository<ShopEntity>,
    @InjectRepository(RiceProductEntity)
    private readonly productRepository: Repository<RiceProductEntity>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // ==================== M31: SALES ORDERS & CREDIT CONTROLS ====================

  async listOrders(companyId: string): Promise<SalesOrderEntity[]> {
    return this.orderRepository.find({
      where: { company_id: companyId },
      relations: ['shop'],
      order: { order_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createOrder(
    companyId: string,
    actorUserId: string,
    dto: CreateSalesOrderDto,
  ): Promise<SalesOrderEntity> {
    const shop = await this.shopRepository.findOne({
      where: { id: dto.shop_id, company_id: companyId },
    });
    if (!shop) throw new NotFoundException('Shop not found in this company');
    if (shop.approval_status !== 'APPROVED') {
      throw new BadRequestException('Shop registration must be APPROVED before accepting orders');
    }

    const productIds = dto.items.map((i) => i.product_id);
    const products = await this.productRepository.findBy({
      id: In(productIds),
      company_id: companyId,
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    const lineItems = dto.items.map((item) => {
      const prod = productMap.get(item.product_id);
      if (!prod) {
        throw new NotFoundException(`Product ${item.product_id} not found`);
      }
      const unitPrice = round2(item.unit_price_lkr ?? Number(prod.wholesale_price_lkr));
      const lineTotal = round2(unitPrice * item.qty_bags);
      return {
        product_id: prod.id,
        sku_code: prod.sku_code,
        name: prod.name,
        qty_bags: item.qty_bags,
        unit_price_lkr: unitPrice,
        line_total_lkr: lineTotal,
      };
    });

    const subtotal = round2(lineItems.reduce((s, i) => s + i.line_total_lkr, 0));
    const discount = round2(dto.discount_lkr ?? 0);
    const tax = round2(dto.tax_lkr ?? 0);
    const total = Math.max(0, round2(subtotal - discount + tax));

    // Mandatory credit controls for CREDIT orders
    let status = 'CONFIRMED';
    let creditReason: string | null = null;

    if (dto.sale_type === 'CREDIT') {
      const openInvoices = await this.invoiceRepository.find({
        where: {
          company_id: companyId,
          shop_id: shop.id,
          status: In(['OPEN', 'PARTIALLY_PAID']),
        },
      });
      const currentOutstanding = round2(
        openInvoices.reduce((s, inv) => s + Number(inv.outstanding_amount_lkr), 0),
      );
      const creditLimit = Number(shop.credit_limit_lkr);

      const reasons: string[] = [];
      if (shop.credit_status !== 'ACTIVE') {
        reasons.push(`Shop credit status is ${shop.credit_status}`);
      }
      if (shop.credit_expiry_date && shop.credit_expiry_date < dto.order_date) {
        reasons.push(`Credit facility expired on ${shop.credit_expiry_date}`);
      }
      if (round2(currentOutstanding + total) > creditLimit) {
        reasons.push(
          `Projected exposure LKR ${round2(currentOutstanding + total)} exceeds credit limit LKR ${creditLimit}`,
        );
      }
      if (reasons.length > 0) {
        status = 'SUSPENDED_CREDIT';
        creditReason = reasons.join('; ');
      }
    }

    const count = await this.orderRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const orderNumber = `SO-${String(count + 1).padStart(5, '0')}`;

    const saved = await this.orderRepository.save(
      this.orderRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id,
        order_number: orderNumber,
        shop_id: shop.id,
        order_date: dto.order_date,
        sale_type: dto.sale_type,
        items: lineItems,
        subtotal_lkr: subtotal.toFixed(2),
        discount_lkr: discount.toFixed(2),
        tax_lkr: tax.toFixed(2),
        total_amount_lkr: total.toFixed(2),
        status,
        credit_exception_reason: creditReason,
        submitted_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: status === 'SUSPENDED_CREDIT' ? 'SALES_ORDER_SUSPENDED_CREDIT' : 'SALES_ORDER_CREATED',
      entity_type: 'sales_order',
      entity_id: saved.id,
      reason: creditReason || undefined,
      new_values: {
        order_number: saved.order_number,
        total_amount_lkr: saved.total_amount_lkr,
        status: saved.status,
      },
    });
    return saved;
  }

  async approveCreditException(
    orderId: string,
    companyId: string,
    actorUserId: string,
    notes: string,
  ): Promise<SalesOrderEntity> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, company_id: companyId },
    });
    if (!order) throw new NotFoundException('Sales order not found');
    if (order.status !== 'SUSPENDED_CREDIT') {
      throw new BadRequestException('Only SUSPENDED_CREDIT orders require credit exception approval');
    }
    if (order.submitted_by === actorUserId) {
      throw new ForbiddenException(
        'Segregation of duties: sales representative cannot approve their own credit exception',
      );
    }

    order.status = 'CONFIRMED';
    order.credit_approved_by = actorUserId;
    order.credit_approved_at = new Date();
    order.notes = [order.notes, `Credit Exception Approved: ${notes.trim()}`]
      .filter(Boolean)
      .join(' | ');

    const saved = await this.orderRepository.save(order);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'CREDIT_EXCEPTION_APPROVED',
      entity_type: 'sales_order',
      entity_id: saved.id,
      reason: notes.trim(),
      new_values: { status: 'CONFIRMED' },
    });
    return saved;
  }

  // ==================== M32: SALES INVOICING ====================

  async listInvoices(companyId: string, shopId?: string): Promise<SalesInvoiceEntity[]> {
    return this.invoiceRepository.find({
      where: shopId ? { company_id: companyId, shop_id: shopId } : { company_id: companyId },
      relations: ['shop'],
      order: { invoice_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createInvoiceFromOrder(
    orderId: string,
    companyId: string,
    actorUserId: string,
  ): Promise<SalesInvoiceEntity> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, company_id: companyId },
      relations: ['shop'],
    });
    if (!order) throw new NotFoundException('Sales order not found');
    if (order.status !== 'CONFIRMED' && order.status !== 'DELIVERED') {
      throw new BadRequestException(
        `Cannot invoice order in status ${order.status} (resolve credit suspension first)`,
      );
    }

    const count = await this.invoiceRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const invoiceNumber = `INV-${String(count + 1).padStart(5, '0')}`;

    const invoiceDate = new Date().toISOString().slice(0, 10);
    const creditDays = order.sale_type === 'CREDIT' ? order.shop?.credit_days ?? 0 : 0;
    const due = new Date(invoiceDate);
    due.setDate(due.getDate() + creditDays);
    const dueDate = due.toISOString().slice(0, 10);

    const invoice = await this.invoiceRepository.save(
      this.invoiceRepository.create({
        company_id: companyId,
        mill_id: order.mill_id,
        invoice_number: invoiceNumber,
        sales_order_id: order.id,
        shop_id: order.shop_id,
        invoice_date: invoiceDate,
        due_date: dueDate,
        sale_type: order.sale_type,
        gross_amount_lkr: order.total_amount_lkr,
        paid_amount_lkr: '0.00',
        credited_amount_lkr: '0.00',
        outstanding_amount_lkr: order.total_amount_lkr,
        status: 'OPEN',
        created_by: actorUserId,
      }),
    );

    order.status = 'INVOICED';
    await this.orderRepository.save(order);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SALES_INVOICE_CREATED',
      entity_type: 'sales_invoice',
      entity_id: invoice.id,
      new_values: {
        invoice_number: invoice.invoice_number,
        gross_amount_lkr: invoice.gross_amount_lkr,
      },
    });
    return invoice;
  }

  // ==================== M33: DELIVERIES & POD ====================

  async listDeliveries(companyId: string): Promise<DeliveryEntity[]> {
    return this.deliveryRepository.find({
      where: { company_id: companyId },
      order: { dispatch_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createDelivery(companyId: string, actorUserId: string, dto: CreateDeliveryDto) {
    const order = await this.orderRepository.findOne({
      where: { id: dto.sales_order_id, company_id: companyId },
    });
    if (!order) throw new NotFoundException('Sales order not found');
    if (order.status === 'SUSPENDED_CREDIT' || order.status === 'CANCELLED') {
      throw new BadRequestException(`Cannot dispatch order in status ${order.status}`);
    }

    const count = await this.deliveryRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const deliveryNumber = `DLV-${String(count + 1).padStart(5, '0')}`;

    const saved = await this.deliveryRepository.save(
      this.deliveryRepository.create({
        company_id: companyId,
        mill_id: order.mill_id,
        delivery_number: deliveryNumber,
        sales_order_id: order.id,
        shop_id: order.shop_id,
        vehicle_number: dto.vehicle_number.trim().toUpperCase(),
        driver_name: dto.driver_name.trim(),
        route_name: dto.route_name?.trim() || null,
        dispatch_date: dto.dispatch_date,
        status: 'DISPATCHED',
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'DELIVERY_DISPATCHED',
      entity_type: 'delivery',
      entity_id: saved.id,
      new_values: { delivery_number: saved.delivery_number, sales_order_id: order.id },
    });
    return saved;
  }

  async confirmDeliveryPod(
    id: string,
    companyId: string,
    actorUserId: string,
    podReceiverName: string,
  ) {
    const delivery = await this.deliveryRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!delivery) throw new NotFoundException('Delivery not found');
    delivery.status = 'DELIVERED';
    delivery.pod_receiver_name = podReceiverName.trim();
    delivery.pod_received_at = new Date();
    const saved = await this.deliveryRepository.save(delivery);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'DELIVERY_POD_CONFIRMED',
      entity_type: 'delivery',
      entity_id: saved.id,
      new_values: { pod_receiver_name: saved.pod_receiver_name },
    });
    return saved;
  }

  // ==================== M34: RETURNS & SHOP STOCK ROTATION ====================

  async listReturns(companyId: string): Promise<ShopReturnEntity[]> {
    return this.returnRepository.find({
      where: { company_id: companyId },
      relations: ['shop'],
      order: { return_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createReturnRequest(
    companyId: string,
    actorUserId: string,
    dto: CreateShopReturnDto,
  ): Promise<ShopReturnEntity> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id: dto.original_invoice_id, company_id: companyId },
    });
    if (!invoice) throw new NotFoundException('Original sales invoice not found');
    if (invoice.status === 'REVERSED') {
      throw new BadRequestException('Cannot create a return against a reversed invoice');
    }

    const count = await this.returnRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const returnNumber = `RET-${String(count + 1).padStart(5, '0')}`;

    const saved = await this.returnRepository.save(
      this.returnRepository.create({
        company_id: companyId,
        mill_id: invoice.mill_id,
        return_number: returnNumber,
        shop_id: invoice.shop_id,
        original_invoice_id: invoice.id,
        return_date: dto.return_date,
        returned_qty_bags: dto.returned_qty_bags,
        valuation_amount_lkr: round2(dto.valuation_amount_lkr).toFixed(2),
        reason: dto.reason.trim(),
        status: 'REQUESTED',
        submitted_by: actorUserId,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SHOP_RETURN_REQUESTED',
      entity_type: 'shop_return',
      entity_id: saved.id,
      new_values: {
        return_number: saved.return_number,
        original_invoice_id: invoice.id,
        returned_qty_bags: saved.returned_qty_bags,
      },
    });
    return saved;
  }

  async authorizeAndQuarantineReturn(id: string, companyId: string, actorUserId: string) {
    const ret = await this.returnRepository.findOne({ where: { id, company_id: companyId } });
    if (!ret) throw new NotFoundException('Return request not found');
    if (ret.status !== 'REQUESTED') {
      throw new BadRequestException('Only REQUESTED returns can be authorized into quarantine');
    }

    ret.status = 'QUARANTINED';
    ret.authorized_by = actorUserId;
    const saved = await this.returnRepository.save(ret);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'SHOP_RETURN_QUARANTINED',
      entity_type: 'shop_return',
      entity_id: saved.id,
      new_values: { status: 'QUARANTINED' },
    });
    return saved;
  }

  async inspectReturnAndIssueCreditNote(
    id: string,
    companyId: string,
    actorUserId: string,
    dto: InspectAndCreditReturnDto,
  ): Promise<ShopReturnEntity> {
    return this.dataSource.transaction(async (manager) => {
      const retRepo = manager.getRepository(ShopReturnEntity);
      const invRepo = manager.getRepository(SalesInvoiceEntity);

      const ret = await retRepo.findOne({
        where: { id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!ret) throw new NotFoundException('Return record not found');
      if (ret.status !== 'QUARANTINED') {
        throw new BadRequestException(
          'Returned stock must be physically QUARANTINED before QC inspection & credit note',
        );
      }
      if (ret.submitted_by === actorUserId) {
        throw new ForbiddenException(
          'Segregation of duties: return submitter cannot self-approve credit note',
        );
      }

      const invoice = await invRepo.findOne({
        where: { id: ret.original_invoice_id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!invoice) throw new NotFoundException('Original invoice not found');

      const creditAmt = round2(dto.credit_note_amount_lkr);
      const maxCreditable = round2(Number(invoice.gross_amount_lkr) - Number(invoice.credited_amount_lkr));
      if (creditAmt > maxCreditable) {
        throw new BadRequestException(
          `Credit note (LKR ${creditAmt}) exceeds remaining creditable invoice gross value (LKR ${maxCreditable})`,
        );
      }

      const cnCount = await retRepo.count({
        where: { company_id: companyId },
        withDeleted: true,
      });
      const creditNoteNumber = `CN-${String(cnCount + 1).padStart(5, '0')}`;

      // Preserve original gross_amount_lkr untouched; record separate credited_amount_lkr
      const nextCredited = round2(Number(invoice.credited_amount_lkr) + creditAmt);
      const nextOutstanding = Math.max(
        0,
        round2(
          Number(invoice.gross_amount_lkr) - Number(invoice.paid_amount_lkr) - nextCredited,
        ),
      );
      invoice.credited_amount_lkr = nextCredited.toFixed(2);
      invoice.outstanding_amount_lkr = nextOutstanding.toFixed(2);
      if (nextOutstanding === 0) invoice.status = 'PAID';
      await invRepo.save(invoice);

      ret.qc_inspected_by = actorUserId;
      ret.qc_disposition = dto.qc_disposition;
      ret.qc_notes = dto.qc_notes.trim();
      ret.credit_note_number = creditNoteNumber;
      ret.credit_note_amount_lkr = creditAmt.toFixed(2);
      ret.credit_note_approved_by = actorUserId;
      ret.status = 'CREDITED';

      const saved = await retRepo.save(ret);

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'CREDIT_NOTE_ISSUED_FOR_RETURN',
        entity_type: 'shop_return',
        entity_id: saved.id,
        new_values: {
          credit_note_number: creditNoteNumber,
          credit_note_amount_lkr: saved.credit_note_amount_lkr,
          qc_disposition: saved.qc_disposition,
          original_invoice_gross_preserved: invoice.gross_amount_lkr,
        },
      });
      return saved;
    });
  }

  // ==================== M35: BILL-TO-BILL COLLECTIONS & BOUNCED CHEQUE ====================

  async listReceipts(companyId: string, shopId?: string): Promise<CustomerReceiptEntity[]> {
    return this.receiptRepository.find({
      where: shopId ? { company_id: companyId, shop_id: shopId } : { company_id: companyId },
      relations: ['shop'],
      order: { receipt_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async recordReceipt(
    companyId: string,
    actorUserId: string,
    dto: RecordCustomerReceiptDto,
  ): Promise<CustomerReceiptEntity> {
    const shop = await this.shopRepository.findOne({
      where: { id: dto.shop_id, company_id: companyId },
    });
    if (!shop) throw new NotFoundException('Shop not found');

    const count = await this.receiptRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const receiptNumber = `RCP-${String(count + 1).padStart(5, '0')}`;
    const amt = round2(dto.amount_lkr).toFixed(2);

    const saved = await this.receiptRepository.save(
      this.receiptRepository.create({
        company_id: companyId,
        receipt_number: receiptNumber,
        shop_id: shop.id,
        receipt_date: dto.receipt_date,
        payment_method: dto.payment_method,
        amount_lkr: amt,
        allocated_amount_lkr: '0.00',
        unallocated_amount_lkr: amt,
        cheque_number: dto.cheque_number?.trim() || null,
        bank_name: dto.bank_name?.trim() || null,
        status: 'POSTED',
        collected_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'CUSTOMER_RECEIPT_POSTED',
      entity_type: 'customer_receipt',
      entity_id: saved.id,
      new_values: {
        receipt_number: saved.receipt_number,
        payment_method: saved.payment_method,
        amount_lkr: saved.amount_lkr,
      },
    });
    return saved;
  }

  async allocateReceipt(
    receiptId: string,
    companyId: string,
    actorUserId: string,
    dto: AllocateReceiptDto,
  ): Promise<CustomerReceiptAllocationEntity> {
    return this.dataSource.transaction(async (manager) => {
      const receiptRepo = manager.getRepository(CustomerReceiptEntity);
      const invoiceRepo = manager.getRepository(SalesInvoiceEntity);
      const allocRepo = manager.getRepository(CustomerReceiptAllocationEntity);

      const receipt = await receiptRepo.findOne({
        where: { id: receiptId, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!receipt) throw new NotFoundException('Customer receipt not found');
      if (receipt.status !== 'POSTED') {
        throw new BadRequestException('Cannot allocate a reversed or bounced receipt');
      }

      const invoice = await invoiceRepo.findOne({
        where: { id: dto.invoice_id, company_id: companyId, shop_id: receipt.shop_id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!invoice) throw new NotFoundException('Invoice not found for this shop');
      if (invoice.status === 'PAID' || invoice.status === 'REVERSED') {
        throw new BadRequestException(`Cannot allocate to invoice in status ${invoice.status}`);
      }

      const reqAmt = round2(dto.allocated_amount_lkr);
      const unalloc = Number(receipt.unallocated_amount_lkr);
      const invOut = Number(invoice.outstanding_amount_lkr);

      if (reqAmt > unalloc) {
        throw new BadRequestException(
          `Allocation (LKR ${reqAmt}) exceeds receipt unallocated balance (LKR ${unalloc})`,
        );
      }
      if (reqAmt > invOut) {
        throw new BadRequestException(
          `Allocation (LKR ${reqAmt}) exceeds invoice outstanding balance (LKR ${invOut})`,
        );
      }

      const alloc = await allocRepo.save(
        allocRepo.create({
          company_id: companyId,
          receipt_id: receipt.id,
          invoice_id: invoice.id,
          allocated_amount_lkr: reqAmt.toFixed(2),
          allocated_by: actorUserId,
        }),
      );

      const nextRecAlloc = round2(Number(receipt.allocated_amount_lkr) + reqAmt);
      receipt.allocated_amount_lkr = nextRecAlloc.toFixed(2);
      receipt.unallocated_amount_lkr = round2(Number(receipt.amount_lkr) - nextRecAlloc).toFixed(2);
      await receiptRepo.save(receipt);

      const nextInvPaid = round2(Number(invoice.paid_amount_lkr) + reqAmt);
      const nextInvOut = round2(
        Number(invoice.gross_amount_lkr) - nextInvPaid - Number(invoice.credited_amount_lkr),
      );
      invoice.paid_amount_lkr = nextInvPaid.toFixed(2);
      invoice.outstanding_amount_lkr = nextInvOut.toFixed(2);
      invoice.status = nextInvOut === 0 ? 'PAID' : 'PARTIALLY_PAID';
      await invoiceRepo.save(invoice);

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'CUSTOMER_RECEIPT_ALLOCATED',
        entity_type: 'customer_receipt_allocation',
        entity_id: alloc.id,
        new_values: {
          receipt_id: receipt.id,
          invoice_id: invoice.id,
          allocated_amount_lkr: alloc.allocated_amount_lkr,
        },
      });
      return alloc;
    });
  }

  async bounceChequeReceipt(
    receiptId: string,
    companyId: string,
    actorUserId: string,
    bouncedReason: string,
  ): Promise<CustomerReceiptEntity> {
    return this.dataSource.transaction(async (manager) => {
      const receiptRepo = manager.getRepository(CustomerReceiptEntity);
      const invoiceRepo = manager.getRepository(SalesInvoiceEntity);
      const allocRepo = manager.getRepository(CustomerReceiptAllocationEntity);

      const receipt = await receiptRepo.findOne({
        where: { id: receiptId, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!receipt) throw new NotFoundException('Customer receipt not found');
      if (receipt.status !== 'POSTED') {
        throw new BadRequestException('Receipt is already reversed/bounced');
      }

      const allocations = await allocRepo.find({
        where: { receipt_id: receipt.id, company_id: companyId },
      });

      // Restore every invoice affected by this bounced cheque
      for (const alloc of allocations) {
        const invoice = await invoiceRepo.findOne({
          where: { id: alloc.invoice_id, company_id: companyId },
          lock: { mode: 'pessimistic_write' },
        });
        if (invoice) {
          const amt = Number(alloc.allocated_amount_lkr);
          const nextPaid = Math.max(0, round2(Number(invoice.paid_amount_lkr) - amt));
          const nextOut = round2(
            Number(invoice.gross_amount_lkr) - nextPaid - Number(invoice.credited_amount_lkr),
          );
          invoice.paid_amount_lkr = nextPaid.toFixed(2);
          invoice.outstanding_amount_lkr = nextOut.toFixed(2);
          invoice.status = nextPaid > 0 ? 'PARTIALLY_PAID' : 'OPEN';
          await invoiceRepo.save(invoice);
        }
      }

      if (allocations.length > 0) {
        await allocRepo.softRemove(allocations);
      }

      receipt.status = 'BOUNCED_REVERSED';
      receipt.allocated_amount_lkr = '0.00';
      receipt.unallocated_amount_lkr = '0.00';
      receipt.bounced_reason = bouncedReason.trim();
      receipt.bounced_by = actorUserId;
      receipt.bounced_at = new Date();
      const saved = await receiptRepo.save(receipt);

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'CHEQUE_BOUNCED_REVERSAL',
        entity_type: 'customer_receipt',
        entity_id: saved.id,
        reason: bouncedReason.trim(),
        new_values: {
          status: 'BOUNCED_REVERSED',
          reversed_allocations_count: allocations.length,
        },
      });
      return saved;
    });
  }

  async getCustomerLedger(companyId: string, shopId: string) {
    const shop = await this.shopRepository.findOne({ where: { id: shopId, company_id: companyId } });
    if (!shop) throw new NotFoundException('Shop not found');

    const [invoices, receipts] = await Promise.all([
      this.invoiceRepository.find({
        where: { company_id: companyId, shop_id: shopId },
        order: { invoice_date: 'ASC' },
      }),
      this.receiptRepository.find({
        where: { company_id: companyId, shop_id: shopId, status: 'POSTED' },
        order: { receipt_date: 'ASC' },
      }),
    ]);

    const activeInvoices = invoices.filter((i) => i.status !== 'REVERSED');
    const totalGrossInvoiced = round2(
      activeInvoices.reduce((s, i) => s + Number(i.gross_amount_lkr), 0),
    );
    const totalCredited = round2(
      activeInvoices.reduce((s, i) => s + Number(i.credited_amount_lkr), 0),
    );
    const totalReceipts = round2(receipts.reduce((s, r) => s + Number(r.amount_lkr), 0));
    const netReceivable = round2(totalGrossInvoiced - totalCredited - totalReceipts);
    const availableCredit = Math.max(0, round2(Number(shop.credit_limit_lkr) - netReceivable));

    return {
      shop: {
        id: shop.id,
        shop_code: shop.shop_code,
        shop_name: shop.shop_name,
        credit_limit_lkr: Number(shop.credit_limit_lkr),
        credit_days: shop.credit_days,
        credit_expiry_date: shop.credit_expiry_date,
        credit_status: shop.credit_status,
      },
      summary: {
        total_gross_invoiced_lkr: totalGrossInvoiced,
        total_credit_notes_lkr: totalCredited,
        total_receipts_lkr: totalReceipts,
        net_receivable_lkr: netReceivable,
        available_credit_lkr: availableCredit,
      },
      invoices: activeInvoices,
      receipts,
    };
  }
}
