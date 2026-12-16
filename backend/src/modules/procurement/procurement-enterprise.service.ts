import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PaddyPurchaseEntity } from './entities/procurement.entity.js';
import {
  M13AdvanceAllocationEntity,
  M13CustomerMillingReceivingEntity,
  M13FarmerAdvanceEntity,
  M13PaymentScheduleEntity,
  M13WeightDiscrepancyEntity,
} from './entities/procurement-enterprise.entity.js';
import {
  OwnershipType,
  PaddyLotEntity,
  PaddyLotStatus,
} from '../inventory-production/entities/inventory-production.entity.js';
import { FarmerEntity } from '../farmers/entities/farmer.entity.js';
import {
  AllocateM13AdvanceDto,
  ConfigureM13PaymentScheduleDto,
  DecideM13DiscrepancyDto,
  ReceiveM13CustomerMillingDto,
  RecordM13FieldVsMillWeightsDto,
  RequestM13FarmerAdvanceDto,
} from './dto/procurement-enterprise.dto.js';
import { AuditSecurityService } from '../audit/audit-security.service.js';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class ProcurementEnterpriseService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(PaddyPurchaseEntity)
    private readonly purchaseRepo: Repository<PaddyPurchaseEntity>,
    @InjectRepository(FarmerEntity)
    private readonly farmerRepo: Repository<FarmerEntity>,
    @InjectRepository(PaddyLotEntity)
    private readonly lotRepo: Repository<PaddyLotEntity>,
    @InjectRepository(M13WeightDiscrepancyEntity)
    private readonly discRepo: Repository<M13WeightDiscrepancyEntity>,
    @InjectRepository(M13PaymentScheduleEntity)
    private readonly schedRepo: Repository<M13PaymentScheduleEntity>,
    @InjectRepository(M13FarmerAdvanceEntity)
    private readonly advRepo: Repository<M13FarmerAdvanceEntity>,
    @InjectRepository(M13AdvanceAllocationEntity)
    private readonly allocRepo: Repository<M13AdvanceAllocationEntity>,
    @InjectRepository(M13CustomerMillingReceivingEntity)
    private readonly custRecvRepo: Repository<M13CustomerMillingReceivingEntity>,
    private readonly auditSecurity: AuditSecurityService,
  ) {}

  /**
   * Rule 1 & Rule 2:
   * - Net mill weight = Mill gross - Mill tare
   * - Final purchase quantity = Mill accepted qty (never overwritten by field weight)
   * - If field weight differs from mill net weight, preserve both & open mandatory discrepancy review on hold
   */
  async recordFieldVsMillWeights(
    companyId: string,
    purchaseId: string,
    actorUserId: string,
    dto: RecordM13FieldVsMillWeightsDto,
  ) {
    const purchase = await this.purchaseRepo.findOne({
      where: { id: purchaseId, company_id: companyId },
    });
    if (!purchase) throw new NotFoundException('Paddy purchase not found');

    if (dto.mill_gross_weight_kg <= dto.mill_tare_weight_kg) {
      throw new BadRequestException('Mill gross weight must exceed mill tare weight');
    }

    const millNet = round2(dto.mill_gross_weight_kg - dto.mill_tare_weight_kg);
    if (dto.mill_accepted_qty_kg > millNet) {
      throw new BadRequestException(
        `Mill accepted quantity (${dto.mill_accepted_qty_kg} kg) cannot exceed mill net weight (${millNet} kg)`,
      );
    }

    const rejected = dto.rejected_qty_kg ?? round2(millNet - dto.mill_accepted_qty_kg);

    // Mill accepted qty drives final purchase amount
    purchase.gross_weight_kg = dto.mill_gross_weight_kg.toFixed(2);
    purchase.tare_weight_kg = dto.mill_tare_weight_kg.toFixed(2);
    purchase.net_weight_kg = millNet.toFixed(2);
    purchase.mill_accepted_qty_kg = dto.mill_accepted_qty_kg.toFixed(2);
    purchase.rejected_qty_kg = rejected.toFixed(2);
    if (dto.estimated_field_qty_kg !== undefined) {
      purchase.estimated_field_qty_kg = dto.estimated_field_qty_kg.toFixed(2);
    }
    if (dto.actual_field_weight_kg !== undefined) {
      purchase.actual_field_weight_kg = dto.actual_field_weight_kg.toFixed(2);
    }

    const rate = Number(purchase.applied_rate_per_kg_lkr);
    const finalPayable = round2(dto.mill_accepted_qty_kg * rate);
    purchase.payable_weight_kg = dto.mill_accepted_qty_kg.toFixed(2);
    purchase.gross_amount_lkr = round2(millNet * rate).toFixed(2);
    purchase.net_payable_lkr = finalPayable.toFixed(2);

    let discrepancy: M13WeightDiscrepancyEntity | null = null;
    if (
      dto.actual_field_weight_kg !== undefined &&
      Math.abs(dto.actual_field_weight_kg - millNet) > 0
    ) {
      const diffKg = round2(millNet - dto.actual_field_weight_kg);
      const diffPct =
        dto.actual_field_weight_kg > 0
          ? round2((Math.abs(diffKg) / dto.actual_field_weight_kg) * 100)
          : 100;

      purchase.discrepancy_hold = true;
      discrepancy = await this.discRepo.save(
        this.discRepo.create({
          company_id: companyId,
          purchase_id: purchase.id,
          farmer_id: purchase.farmer_id,
          vehicle_id: dto.vehicle_id ?? null,
          driver_id: dto.driver_id ?? null,
          procurement_officer_id: actorUserId,
          field_weight_kg: dto.actual_field_weight_kg.toFixed(2),
          mill_net_weight_kg: millNet.toFixed(2),
          difference_kg: diffKg.toFixed(2),
          difference_pct: diffPct.toFixed(2),
          investigation_explanation: dto.investigation_explanation ?? null,
          evidence_note: dto.evidence_note ?? null,
          status: 'OPEN_INVESTIGATION',
        }),
      );

      await this.auditSecurity.recordSecurityEvent(companyId, actorUserId, {
        category: 'PROCUREMENT_INVENTORY',
        severity: 'HIGH',
        outcome: 'SUCCESS',
        module_code: 'M13',
        entity_type: 'm13_weight_discrepancies',
        entity_id: discrepancy.id,
        is_suspicious: diffPct >= 5,
        summary: `Field vs Mill discrepancy (${diffKg} kg / ${diffPct}%) on ${purchase.purchase_number} — purchase placed on HOLD`,
      });
    }

    const updated = await this.purchaseRepo.save(purchase);
    return { purchase: updated, discrepancy };
  }

  async decideDiscrepancy(
    companyId: string,
    discrepancyId: string,
    reviewerUserId: string,
    dto: DecideM13DiscrepancyDto,
  ) {
    const disc = await this.discRepo.findOne({
      where: { id: discrepancyId, company_id: companyId },
    });
    if (!disc) throw new NotFoundException('Weight discrepancy not found');

    if (disc.status !== 'OPEN_INVESTIGATION' && disc.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Discrepancy already finalized and cannot be silently modified');
    }
    if (disc.procurement_officer_id && disc.procurement_officer_id === reviewerUserId) {
      throw new ForbiddenException(
        'Segregation of Duties violation: procurement officer cannot approve their own weight discrepancy',
      );
    }
    if (!dto.decision_notes?.trim()) {
      throw new BadRequestException('Management decision notes are mandatory');
    }

    disc.status = dto.decision === 'APPROVE_HOLD_RELEASED' ? 'APPROVED_HOLD_RELEASED' : 'REJECTED';
    disc.reviewed_by = reviewerUserId;
    disc.reviewed_at = new Date();
    disc.decision_notes = dto.decision_notes.trim();
    const saved = await this.discRepo.save(disc);

    if (dto.decision === 'APPROVE_HOLD_RELEASED') {
      const purchase = await this.purchaseRepo.findOne({
        where: { id: disc.purchase_id, company_id: companyId },
      });
      if (purchase) {
        purchase.discrepancy_hold = false;
        await this.purchaseRepo.save(purchase);
      }
    }

    await this.auditSecurity.recordSecurityEvent(companyId, reviewerUserId, {
      category: 'APPROVAL',
      severity: 'MEDIUM',
      outcome: 'SUCCESS',
      module_code: 'M13',
      entity_type: 'm13_weight_discrepancies',
      entity_id: saved.id,
      summary: `Weight discrepancy ${saved.id} decision: ${saved.status}`,
    });

    return saved;
  }

  /**
   * Rule 3: Full, Partial & Scheduled payment arrangements
   */
  async configurePaymentSchedule(
    companyId: string,
    purchaseId: string,
    actorUserId: string,
    dto: ConfigureM13PaymentScheduleDto,
  ) {
    const purchase = await this.purchaseRepo.findOne({
      where: { id: purchaseId, company_id: companyId },
    });
    if (!purchase) throw new NotFoundException('Paddy purchase not found');
    if (purchase.discrepancy_hold) {
      throw new BadRequestException(
        'Cannot schedule settlement while purchase is on unresolved weight discrepancy hold',
      );
    }
    if (!dto.installments || dto.installments.length === 0) {
      throw new BadRequestException('At least one installment must be configured');
    }
    if (dto.arrangement_type === 'FULL' && dto.installments.length > 1) {
      throw new BadRequestException('FULL payment arrangement supports exactly 1 settlement tranche');
    }

    const totalScheduled = round2(
      dto.installments.reduce((sum, i) => sum + Number(i.scheduled_amount_lkr), 0),
    );
    const payable = round2(Number(purchase.net_payable_lkr));
    if (totalScheduled > payable) {
      throw new BadRequestException(
        `Scheduled amount (${totalScheduled} LKR) exceeds net payable (${payable} LKR)`,
      );
    }

    purchase.payment_arrangement = dto.arrangement_type;
    await this.purchaseRepo.save(purchase);

    const rows: M13PaymentScheduleEntity[] = [];
    for (let idx = 0; idx < dto.installments.length; idx++) {
      const item = dto.installments[idx];
      const saved = await this.schedRepo.save(
        this.schedRepo.create({
          company_id: companyId,
          purchase_id: purchase.id,
          farmer_id: purchase.farmer_id,
          arrangement_type: dto.arrangement_type,
          installment_no: idx + 1,
          due_date: item.due_date,
          scheduled_amount_lkr: item.scheduled_amount_lkr.toFixed(2),
          paid_amount_lkr: '0.00',
          status: 'SCHEDULED',
          created_by: actorUserId,
        }),
      );
      rows.push(saved);
    }

    return { purchase_id: purchase.id, arrangement_type: dto.arrangement_type, installments: rows };
  }

  /**
   * Rule 4: Farmer Advances — M11 verified check, idempotency, SoD approval, single-deduction allocation
   */
  async requestAdvance(
    companyId: string,
    actorUserId: string,
    dto: RequestM13FarmerAdvanceDto,
  ) {
    if (dto.idempotency_key) {
      const dup = await this.advRepo.findOne({
        where: { company_id: companyId, idempotency_key: dto.idempotency_key },
      });
      if (dup) {
        throw new ConflictException(
          `Duplicate advance prevented by idempotency key (${dup.advance_code})`,
        );
      }
    }

    const farmer = await this.farmerRepo.findOne({
      where: { id: dto.farmer_id, company_id: companyId },
    });
    if (!farmer) throw new NotFoundException('Farmer not found in company scope');
    if (farmer.status !== 'active' && farmer.verification_status !== 'ACTIVE') {
      throw new BadRequestException('Advances cannot be issued to an unverified or inactive farmer');
    }

    return this.advRepo.save(
      this.advRepo.create({
        company_id: companyId,
        advance_code: `ADV-${Date.now().toString(36).toUpperCase()}`,
        idempotency_key: dto.idempotency_key ?? null,
        farmer_id: farmer.id,
        mill_id: dto.mill_id ?? null,
        agreement_ref: dto.agreement_ref ?? null,
        requested_amount_lkr: dto.requested_amount_lkr.toFixed(2),
        allocated_amount_lkr: '0.00',
        unallocated_balance_lkr: dto.requested_amount_lkr.toFixed(2),
        reason: dto.reason,
        status: 'PENDING_APPROVAL',
        requested_by: actorUserId,
      }),
    );
  }

  async approveAdvance(companyId: string, advanceId: string, approverUserId: string, paymentRef?: string) {
    const adv = await this.advRepo.findOne({ where: { id: advanceId, company_id: companyId } });
    if (!adv) throw new NotFoundException('Farmer advance not found');
    if (adv.requested_by === approverUserId) {
      throw new ForbiddenException(
        'Segregation of Duties violation: advance requester cannot approve their own advance',
      );
    }
    if (adv.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Advance in status ${adv.status} cannot be approved`);
    }

    adv.status = 'APPROVED_UNALLOCATED';
    adv.approved_by = approverUserId;
    adv.approved_at = new Date();
    adv.payment_ref = paymentRef ?? `M16-PAY-${Date.now().toString(36).toUpperCase()}`;
    return this.advRepo.save(adv);
  }

  async allocateAdvance(
    companyId: string,
    advanceId: string,
    actorUserId: string,
    dto: AllocateM13AdvanceDto,
  ) {
    const adv = await this.advRepo.findOne({ where: { id: advanceId, company_id: companyId } });
    if (!adv) throw new NotFoundException('Farmer advance not found');
    if (!['APPROVED_UNALLOCATED', 'PARTIALLY_ALLOCATED'].includes(adv.status)) {
      throw new BadRequestException(`Advance must be approved before allocation (status: ${adv.status})`);
    }

    const purchase = await this.purchaseRepo.findOne({
      where: { id: dto.purchase_id, company_id: companyId },
    });
    if (!purchase) throw new NotFoundException('Target paddy purchase not found');
    if (purchase.farmer_id !== adv.farmer_id) {
      throw new ForbiddenException('Cross-farmer allocation prohibited');
    }

    // Double deduction check
    const existingAlloc = await this.allocRepo.findOne({
      where: { company_id: companyId, advance_id: adv.id, purchase_id: purchase.id },
    });
    if (existingAlloc) {
      throw new ConflictException('Advance is already allocated to this purchase (double deduction blocked)');
    }

    const unallocated = Number(adv.unallocated_balance_lkr);
    if (dto.allocated_amount_lkr > unallocated) {
      throw new BadRequestException(
        `Allocation amount (${dto.allocated_amount_lkr}) exceeds remaining unallocated advance (${unallocated})`,
      );
    }

    const alloc = await this.allocRepo.save(
      this.allocRepo.create({
        company_id: companyId,
        advance_id: adv.id,
        purchase_id: purchase.id,
        allocated_amount_lkr: dto.allocated_amount_lkr.toFixed(2),
        allocated_by: actorUserId,
      }),
    );

    const newAllocated = round2(Number(adv.allocated_amount_lkr) + dto.allocated_amount_lkr);
    const newRemaining = round2(Number(adv.requested_amount_lkr) - newAllocated);
    adv.allocated_amount_lkr = newAllocated.toFixed(2);
    adv.unallocated_balance_lkr = newRemaining.toFixed(2);
    adv.status = newRemaining <= 0 ? 'FULLY_ALLOCATED' : 'PARTIALLY_ALLOCATED';
    await this.advRepo.save(adv);

    return { advance: adv, allocation: alloc };
  }

  /**
   * Rule 5 & Rule 6: Customer-Owned Milling Service Receiving (NEVER mixes with company purchases or stock)
   */
  async receiveCustomerMillingPaddy(
    companyId: string,
    actorUserId: string,
    dto: ReceiveM13CustomerMillingDto,
  ) {
    if (dto.gross_weight_kg <= dto.tare_weight_kg) {
      throw new BadRequestException('Gross weight must exceed tare weight');
    }
    const netWeight = round2(dto.gross_weight_kg - dto.tare_weight_kg);
    if (dto.accepted_qty_kg > netWeight) {
      throw new BadRequestException('Accepted weight cannot exceed net weight');
    }
    const rejected = dto.rejected_qty_kg ?? round2(netWeight - dto.accepted_qty_kg);

    return this.dataSource.transaction(async (manager) => {
      const lotRepo = manager.getRepository(PaddyLotEntity);
      const recvRepo = manager.getRepository(M13CustomerMillingReceivingEntity);

      // Strictly create CUSTOMER_OWNED_PADDY lot — NEVER COMPANY_OWNED_PADDY and NEVER a paddy_purchases payable!
      const lot = await lotRepo.save(
        lotRepo.create({
          lot_number: `CUST-LOT-${Date.now().toString(36).toUpperCase()}`,
          company_id: companyId,
          mill_id: dto.mill_id,
          warehouse_name: 'Customer Service Paddy Bay',
          ownership_type: OwnershipType.CUSTOMER_OWNED_PADDY,
          owner_reference: dto.contract_ref.trim(),
          owner_name: dto.customer_name.trim(),
          paddy_variety: dto.variety_id,
          grade_code: 'CUSTOMER_SERVICE',
          quantity_received_kg: dto.accepted_qty_kg.toFixed(2),
          current_quantity_kg: dto.accepted_qty_kg.toFixed(2),
          moisture_percent: dto.moisture_percent.toFixed(2),
          unit_cost_lkr: null,
          status: PaddyLotStatus.ACTIVE,
          notes: `Service Contract ${dto.contract_ref} | Whole:${dto.whole_rice_owner ?? 'CUSTOMER'} Broken:${dto.broken_rice_owner ?? 'CUSTOMER'} Bran:${dto.bran_owner ?? 'CUSTOMER'} Husk:${dto.husk_owner ?? 'MILL'}`,
          created_by: actorUserId,
        }),
      );

      const receiving = await recvRepo.save(
        recvRepo.create({
          company_id: companyId,
          mill_id: dto.mill_id,
          service_job_no: `SRV-${Date.now().toString(36).toUpperCase()}`,
          ownership_classification: 'CUSTOMER_OWNED_MILLING_SERVICE',
          customer_name: dto.customer_name.trim(),
          customer_phone: dto.customer_phone.trim(),
          contract_ref: dto.contract_ref.trim(),
          variety_id: dto.variety_id,
          vehicle_number: dto.vehicle_number ?? null,
          gross_weight_kg: dto.gross_weight_kg.toFixed(2),
          tare_weight_kg: dto.tare_weight_kg.toFixed(2),
          net_weight_kg: netWeight.toFixed(2),
          accepted_qty_kg: dto.accepted_qty_kg.toFixed(2),
          rejected_qty_kg: rejected.toFixed(2),
          moisture_percent: dto.moisture_percent.toFixed(2),
          whole_rice_owner: dto.whole_rice_owner ?? 'CUSTOMER',
          broken_rice_owner: dto.broken_rice_owner ?? 'CUSTOMER',
          bran_owner: dto.bran_owner ?? 'CUSTOMER',
          husk_owner: dto.husk_owner ?? 'MILL',
          milling_fee_lkr: dto.milling_fee_lkr.toFixed(2),
          customer_paddy_lot_id: lot.id,
          status: 'RECEIVED',
          created_by: actorUserId,
        }),
      );

      return { receiving, customer_lot: lot };
    });
  }

  async getDashboard(companyId: string) {
    const [purchases, discrepancies, schedules, advances, customerReceivings] =
      await Promise.all([
        this.purchaseRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
        this.discRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
        this.schedRepo.find({ where: { company_id: companyId }, order: { due_date: 'ASC' }, take: 100 }),
        this.advRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
        this.custRecvRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
      ]);

    const companyPurchasesKg = purchases
      .filter((p) => p.ownership_classification === 'COMPANY_PURCHASE')
      .reduce((sum, p) => sum + Number(p.mill_accepted_qty_kg ?? p.net_weight_kg ?? 0), 0);

    const customerServiceKg = customerReceivings.reduce(
      (sum, r) => sum + Number(r.accepted_qty_kg ?? 0),
      0,
    );

    const unresolvedDiscrepancies = discrepancies.filter((d) =>
      ['OPEN_INVESTIGATION', 'PENDING_APPROVAL'].includes(d.status),
    ).length;

    const outstandingAdvanceLkr = advances
      .filter((a) => !['REJECTED', 'CANCELLED'].includes(a.status))
      .reduce((sum, a) => sum + Number(a.unallocated_balance_lkr ?? 0), 0);

    return {
      summary: {
        company_purchase_qty_kg: round2(companyPurchasesKg),
        customer_service_qty_kg: round2(customerServiceKg),
        unresolved_discrepancies: unresolvedDiscrepancies,
        purchases_on_discrepancy_hold: purchases.filter((p) => p.discrepancy_hold).length,
        advances_pending_approval: advances.filter((a) => a.status === 'PENDING_APPROVAL').length,
        outstanding_advance_balance_lkr: round2(outstandingAdvanceLkr),
        scheduled_installments_count: schedules.length,
        customer_service_jobs_count: customerReceivings.length,
        milling_service_fee_total_lkr: round2(
          customerReceivings.reduce((sum, r) => sum + Number(r.milling_fee_lkr || 0), 0),
        ),
      },
      discrepancies,
      schedules,
      advances,
      customer_receivings: customerReceivings,
    };
  }
}
