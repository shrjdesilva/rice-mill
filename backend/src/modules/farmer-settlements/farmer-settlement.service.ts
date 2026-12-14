import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  FarmerPaymentAllocationEntity,
  FarmerPaymentEntity,
} from './entities/farmer-settlement.entity.js';
import {
  AllocateFarmerPaymentDto,
  CreateFarmerPaymentDto,
} from './dto/farmer-settlement.dto.js';
import { FarmerEntity } from '../farmers/entities/farmer.entity.js';
import { PaddyPurchaseEntity } from '../procurement/entities/procurement.entity.js';
import { AuditService } from '../audit/audit.service.js';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class FarmerSettlementService {
  constructor(
    @InjectRepository(FarmerPaymentEntity)
    private readonly paymentRepository: Repository<FarmerPaymentEntity>,
    @InjectRepository(FarmerPaymentAllocationEntity)
    private readonly allocationRepository: Repository<FarmerPaymentAllocationEntity>,
    @InjectRepository(FarmerEntity)
    private readonly farmerRepository: Repository<FarmerEntity>,
    @InjectRepository(PaddyPurchaseEntity)
    private readonly purchaseRepository: Repository<PaddyPurchaseEntity>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  async listPayments(
    companyId: string,
    farmerId?: string,
    status?: string,
  ): Promise<FarmerPaymentEntity[]> {
    const where: Record<string, unknown> = { company_id: companyId };
    if (farmerId) where.farmer_id = farmerId;
    if (status) where.status = status;

    return this.paymentRepository.find({
      where,
      relations: ['farmer', 'allocations'],
      order: { payment_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createPayment(
    companyId: string,
    actorUserId: string,
    dto: CreateFarmerPaymentDto,
  ): Promise<FarmerPaymentEntity> {
    const farmer = await this.farmerRepository.findOne({
      where: { id: dto.farmer_id, company_id: companyId },
    });
    if (!farmer) {
      throw new NotFoundException('Farmer not found in this company');
    }

    const count = await this.paymentRepository.count({
      where: { company_id: companyId },
      withDeleted: true,
    });
    const paymentNumber = `FPM-${String(count + 1).padStart(5, '0')}`;
    const amount = round2(dto.amount_lkr).toFixed(2);

    const saved = await this.paymentRepository.save(
      this.paymentRepository.create({
        company_id: companyId,
        mill_id: dto.mill_id || null,
        payment_number: paymentNumber,
        farmer_id: farmer.id,
        payment_type: dto.payment_type,
        payment_method: dto.payment_method,
        payment_date: dto.payment_date,
        amount_lkr: amount,
        allocated_amount_lkr: '0.00',
        unallocated_amount_lkr: amount,
        bank_name: dto.bank_name?.trim() || null,
        bank_reference: dto.bank_reference?.trim() || null,
        cheque_number: dto.cheque_number?.trim() || null,
        status: 'PENDING_APPROVAL',
        submitted_by: actorUserId,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'FARMER_PAYMENT_SUBMITTED',
      entity_type: 'farmer_payment',
      entity_id: saved.id,
      new_values: {
        payment_number: saved.payment_number,
        farmer_id: saved.farmer_id,
        payment_type: saved.payment_type,
        payment_method: saved.payment_method,
        amount_lkr: saved.amount_lkr,
      },
    });
    return saved;
  }

  async approvePayment(
    id: string,
    companyId: string,
    actorUserId: string,
    approvalNotes: string,
  ): Promise<FarmerPaymentEntity> {
    const payment = await this.paymentRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!payment) throw new NotFoundException('Farmer payment not found');
    if (payment.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Only PENDING_APPROVAL payments can be approved');
    }
    if (payment.submitted_by === actorUserId) {
      throw new ForbiddenException(
        'Segregation of duties: payment submitter cannot self-approve',
      );
    }

    payment.status = 'APPROVED';
    payment.approved_by = actorUserId;
    payment.approved_at = new Date();
    payment.approval_notes = approvalNotes.trim();

    const saved = await this.paymentRepository.save(payment);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'FARMER_PAYMENT_APPROVED',
      entity_type: 'farmer_payment',
      entity_id: saved.id,
      reason: approvalNotes.trim(),
      new_values: { status: 'APPROVED', amount_lkr: saved.amount_lkr },
    });
    return saved;
  }

  async rejectPayment(
    id: string,
    companyId: string,
    actorUserId: string,
    approvalNotes: string,
  ): Promise<FarmerPaymentEntity> {
    const payment = await this.paymentRepository.findOne({
      where: { id, company_id: companyId },
    });
    if (!payment) throw new NotFoundException('Farmer payment not found');
    if (payment.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Only PENDING_APPROVAL payments can be rejected');
    }
    if (payment.submitted_by === actorUserId) {
      throw new ForbiddenException('Segregation of duties: submitter cannot self-review');
    }

    payment.status = 'REJECTED';
    payment.approved_by = actorUserId;
    payment.approved_at = new Date();
    payment.approval_notes = approvalNotes.trim();

    const saved = await this.paymentRepository.save(payment);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'FARMER_PAYMENT_REJECTED',
      entity_type: 'farmer_payment',
      entity_id: saved.id,
      reason: approvalNotes.trim(),
      new_values: { status: 'REJECTED' },
    });
    return saved;
  }

  async allocatePayment(
    paymentId: string,
    companyId: string,
    actorUserId: string,
    dto: AllocateFarmerPaymentDto,
  ): Promise<FarmerPaymentAllocationEntity> {
    return this.dataSource.transaction(async (manager) => {
      const paymentRepo = manager.getRepository(FarmerPaymentEntity);
      const purchaseRepo = manager.getRepository(PaddyPurchaseEntity);
      const allocRepo = manager.getRepository(FarmerPaymentAllocationEntity);

      const payment = await paymentRepo.findOne({
        where: { id: paymentId, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!payment) throw new NotFoundException('Farmer payment not found');
      if (payment.status !== 'APPROVED') {
        throw new BadRequestException('Only APPROVED payments can be allocated');
      }

      const purchase = await purchaseRepo.findOne({
        where: {
          id: dto.purchase_id,
          company_id: companyId,
          farmer_id: payment.farmer_id,
        },
        lock: { mode: 'pessimistic_write' },
      });
      if (!purchase) {
        throw new NotFoundException('Approved purchase not found for this farmer');
      }
      if (purchase.status !== 'APPROVED') {
        throw new BadRequestException('Can only allocate payments to APPROVED purchases');
      }

      const unallocated = Number(payment.unallocated_amount_lkr);
      const requestAmt = round2(dto.allocated_amount_lkr);
      if (requestAmt > unallocated) {
        throw new BadRequestException(
          `Allocation (LKR ${requestAmt}) exceeds payment unallocated balance (LKR ${unallocated})`,
        );
      }

      const existingPurchaseAllocs = await allocRepo.find({
        where: { purchase_id: purchase.id, company_id: companyId },
      });
      const alreadyAllocatedToPurchase = round2(
        existingPurchaseAllocs.reduce((sum, a) => sum + Number(a.allocated_amount_lkr), 0),
      );
      const purchaseRemaining = round2(
        Number(purchase.net_payable_lkr) - alreadyAllocatedToPurchase,
      );

      if (requestAmt > purchaseRemaining) {
        throw new BadRequestException(
          `Allocation (LKR ${requestAmt}) exceeds purchase outstanding balance (LKR ${purchaseRemaining})`,
        );
      }

      const allocation = await allocRepo.save(
        allocRepo.create({
          company_id: companyId,
          payment_id: payment.id,
          purchase_id: purchase.id,
          allocated_amount_lkr: requestAmt.toFixed(2),
          allocated_by: actorUserId,
          notes: dto.notes?.trim() || null,
        }),
      );

      const nextAllocated = round2(Number(payment.allocated_amount_lkr) + requestAmt);
      const nextUnallocated = round2(Number(payment.amount_lkr) - nextAllocated);
      payment.allocated_amount_lkr = nextAllocated.toFixed(2);
      payment.unallocated_amount_lkr = nextUnallocated.toFixed(2);
      await paymentRepo.save(payment);

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'FARMER_PAYMENT_ALLOCATED',
        entity_type: 'farmer_payment_allocation',
        entity_id: allocation.id,
        new_values: {
          payment_id: payment.id,
          purchase_id: purchase.id,
          allocated_amount_lkr: allocation.allocated_amount_lkr,
        },
      });

      return allocation;
    });
  }

  async reversePayment(
    id: string,
    companyId: string,
    actorUserId: string,
    reason: string,
  ): Promise<FarmerPaymentEntity> {
    return this.dataSource.transaction(async (manager) => {
      const paymentRepo = manager.getRepository(FarmerPaymentEntity);
      const allocRepo = manager.getRepository(FarmerPaymentAllocationEntity);

      const payment = await paymentRepo.findOne({
        where: { id, company_id: companyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!payment) throw new NotFoundException('Farmer payment not found');
      if (payment.status !== 'APPROVED') {
        throw new BadRequestException('Only APPROVED payments can be reversed');
      }

      // Soft-remove allocations so history is preserved while purchase balances restore
      const allocations = await allocRepo.find({
        where: { payment_id: payment.id, company_id: companyId },
      });
      if (allocations.length > 0) {
        await allocRepo.softRemove(allocations);
      }

      payment.status = 'REVERSED';
      payment.allocated_amount_lkr = '0.00';
      payment.unallocated_amount_lkr = '0.00';
      payment.approval_notes = `REVERSED: ${reason.trim()}`;

      const saved = await paymentRepo.save(payment);

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'FARMER_PAYMENT_REVERSED',
        entity_type: 'farmer_payment',
        entity_id: saved.id,
        reason: reason.trim(),
        new_values: { status: 'REVERSED', reversed_allocations: allocations.length },
      });

      return saved;
    });
  }

  async getFarmerLedger(companyId: string, farmerId: string) {
    const farmer = await this.farmerRepository.findOne({
      where: { id: farmerId, company_id: companyId },
    });
    if (!farmer) throw new NotFoundException('Farmer not found in this company');

    const [purchases, payments, allocations] = await Promise.all([
      this.purchaseRepository.find({
        where: { company_id: companyId, farmer_id: farmerId, status: 'APPROVED' },
        order: { purchase_date: 'ASC', created_at: 'ASC' },
      }),
      this.paymentRepository.find({
        where: { company_id: companyId, farmer_id: farmerId, status: 'APPROVED' },
        order: { payment_date: 'ASC', created_at: 'ASC' },
      }),
      this.allocationRepository.find({
        where: { company_id: companyId },
      }),
    ]);

    const allocByPurchase = new Map<string, number>();
    for (const a of allocations) {
      allocByPurchase.set(
        a.purchase_id,
        round2((allocByPurchase.get(a.purchase_id) ?? 0) + Number(a.allocated_amount_lkr)),
      );
    }

    const totalApprovedPurchases = round2(
      purchases.reduce((sum, p) => sum + Number(p.net_payable_lkr), 0),
    );
    const totalPaidSettlements = round2(
      payments
        .filter((p) => p.payment_type === 'SETTLEMENT')
        .reduce((sum, p) => sum + Number(p.amount_lkr), 0),
    );
    const totalAdvances = round2(
      payments
        .filter((p) => p.payment_type === 'ADVANCE')
        .reduce((sum, p) => sum + Number(p.amount_lkr), 0),
    );
    const totalPaidAll = round2(totalPaidSettlements + totalAdvances);
    const netOutstandingPayable = round2(totalApprovedPurchases - totalPaidAll);

    const purchaseBalances = purchases.map((p) => {
      const allocated = allocByPurchase.get(p.id) ?? 0;
      const total = Number(p.net_payable_lkr);
      return {
        purchase_id: p.id,
        purchase_number: p.purchase_number,
        purchase_date: p.purchase_date,
        payable_weight_kg: p.payable_weight_kg,
        net_payable_lkr: total,
        allocated_lkr: allocated,
        outstanding_lkr: round2(total - allocated),
      };
    });

    const entries = [
      ...purchases.map((p) => ({
        date: p.purchase_date,
        type: 'PURCHASE_PAYABLE',
        reference: p.purchase_number,
        credit_lkr: Number(p.net_payable_lkr),
        debit_lkr: 0,
      })),
      ...payments.map((p) => ({
        date: p.payment_date,
        type: p.payment_type === 'ADVANCE' ? 'FARMER_ADVANCE' : 'FARMER_SETTLEMENT',
        reference: p.payment_number,
        credit_lkr: 0,
        debit_lkr: Number(p.amount_lkr),
      })),
    ].sort((a, b) => a.date.localeCompare(b.date));

    let running = 0;
    const ledger = entries.map((e) => {
      running = round2(running + e.credit_lkr - e.debit_lkr);
      return { ...e, running_balance_lkr: running };
    });

    return {
      farmer: {
        id: farmer.id,
        farmer_code: farmer.farmer_code,
        full_name: farmer.full_name,
        phone: farmer.phone,
      },
      summary: {
        total_approved_purchases_lkr: totalApprovedPurchases,
        total_paid_settlements_lkr: totalPaidSettlements,
        total_advances_lkr: totalAdvances,
        total_paid_lkr: totalPaidAll,
        net_outstanding_payable_lkr: netOutstandingPayable,
      },
      purchase_balances: purchaseBalances,
      ledger,
    };
  }
}
