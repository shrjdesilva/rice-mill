import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { FarmEntity, FarmerEntity } from './entities/farmer.entity.js';
import {
  M11CultivationRecordEntity,
  M11CultivationSeasonEntity,
  M11FarmerAgreementEntity,
  M11FarmerDocumentEntity,
  M11FarmerVerificationLogEntity,
} from './entities/farmer-enterprise.entity.js';
import {
  AddM11FarmerDocumentDto,
  CreateM11AgreementDto,
  CreateM11CultivationDto,
  CreateM11SeasonDto,
  DecideM11VerificationDto,
  RecordM11ActualHarvestDto,
} from './dto/farmer-enterprise.dto.js';
import { AuditSecurityService } from '../audit/audit-security.service.js';

@Injectable()
export class FarmerEnterpriseService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(FarmerEntity)
    private readonly farmerRepo: Repository<FarmerEntity>,
    @InjectRepository(FarmEntity)
    private readonly farmRepo: Repository<FarmEntity>,
    @InjectRepository(M11CultivationSeasonEntity)
    private readonly seasonRepo: Repository<M11CultivationSeasonEntity>,
    @InjectRepository(M11CultivationRecordEntity)
    private readonly cultRepo: Repository<M11CultivationRecordEntity>,
    @InjectRepository(M11FarmerDocumentEntity)
    private readonly docRepo: Repository<M11FarmerDocumentEntity>,
    @InjectRepository(M11FarmerAgreementEntity)
    private readonly agrRepo: Repository<M11FarmerAgreementEntity>,
    @InjectRepository(M11FarmerVerificationLogEntity)
    private readonly verLogRepo: Repository<M11FarmerVerificationLogEntity>,
    private readonly auditSecurity: AuditSecurityService,
  ) {}

  async seedDefaultSeasons(companyId: string, actorUserId: string) {
    const year = new Date().getFullYear();
    const defaults = [
      {
        season_code: `YALA-${year}`,
        name: `Yala Season ${year}`,
        season_type: 'YALA',
        season_year: year,
        start_date: `${year}-04-01`,
        end_date: `${year}-08-31`,
      },
      {
        season_code: `MAHA-${year}`,
        name: `Maha Season ${year}/${year + 1}`,
        season_type: 'MAHA',
        season_year: year,
        start_date: `${year}-09-15`,
        end_date: `${year + 1}-03-15`,
      },
    ];

    let created = 0;
    for (const s of defaults) {
      const exists = await this.seasonRepo.findOne({
        where: { company_id: companyId, season_code: s.season_code },
      });
      if (exists) continue;
      await this.seasonRepo.save(
        this.seasonRepo.create({
          company_id: companyId,
          ...s,
          status: 'ACTIVE',
          created_by: actorUserId,
        }),
      );
      created++;
    }
    return { created };
  }

  async createSeason(companyId: string, actorUserId: string, dto: CreateM11SeasonDto) {
    const exists = await this.seasonRepo.findOne({
      where: { company_id: companyId, season_code: dto.season_code },
    });
    if (exists) throw new ConflictException(`Season code '${dto.season_code}' already exists`);
    return this.seasonRepo.save(
      this.seasonRepo.create({
        company_id: companyId,
        ...dto,
        status: 'ACTIVE',
        created_by: actorUserId,
      }),
    );
  }

  async createCultivationRecord(
    companyId: string,
    actorUserId: string,
    dto: CreateM11CultivationDto,
  ) {
    const farm = await this.farmRepo.findOne({
      where: { id: dto.farm_id, farmer_id: dto.farmer_id, company_id: companyId },
    });
    if (!farm) throw new NotFoundException('Farm not found for this farmer in company scope');

    const dup = await this.cultRepo.findOne({
      where: {
        company_id: companyId,
        farm_id: dto.farm_id,
        season_id: dto.season_id,
        paddy_variety: dto.paddy_variety.trim(),
      },
    });
    if (dup) {
      throw new ConflictException(
        `Cultivation record already exists for this farm, season, and variety '${dto.paddy_variety}'`,
      );
    }

    return this.cultRepo.save(
      this.cultRepo.create({
        company_id: companyId,
        cultivation_code: `CLT-${Date.now().toString(36).toUpperCase()}`,
        farmer_id: dto.farmer_id,
        farm_id: dto.farm_id,
        season_id: dto.season_id,
        paddy_variety: dto.paddy_variety.trim(),
        cultivated_extent: dto.cultivated_extent.toFixed(2),
        extent_unit: dto.extent_unit ?? 'ACRES',
        planting_date: dto.planting_date ?? null,
        expected_harvest_date: dto.expected_harvest_date ?? null,
        expected_quantity_kg: dto.expected_quantity_kg.toFixed(2),
        status: 'PLANNED',
        notes: dto.notes ?? null,
        created_by: actorUserId,
      }),
    );
  }

  async recordActualHarvest(
    companyId: string,
    cultivationId: string,
    dto: RecordM11ActualHarvestDto,
  ) {
    const rec = await this.cultRepo.findOne({
      where: { id: cultivationId, company_id: companyId },
    });
    if (!rec) throw new NotFoundException('Cultivation record not found');
    rec.actual_harvest_kg = dto.actual_harvest_kg.toFixed(2);
    rec.status = 'HARVESTED';
    if (dto.notes) rec.notes = dto.notes;
    return this.cultRepo.save(rec);
  }

  async addDocument(companyId: string, actorUserId: string, dto: AddM11FarmerDocumentDto) {
    const existing = await this.docRepo.find({
      where: {
        company_id: companyId,
        farmer_id: dto.farmer_id,
        document_category: dto.document_category,
      },
      order: { version_no: 'DESC' },
    });
    const nextVersion = existing.length > 0 ? existing[0].version_no + 1 : 1;
    const sensitive =
      dto.is_sensitive ?? ['NIC_COPY', 'BANK_BOOK'].includes(dto.document_category);

    return this.docRepo.save(
      this.docRepo.create({
        company_id: companyId,
        farmer_id: dto.farmer_id,
        farm_id: dto.farm_id ?? null,
        document_category: dto.document_category,
        title: dto.title,
        file_ref: dto.file_ref,
        version_no: nextVersion,
        issue_date: dto.issue_date ?? null,
        expiry_date: dto.expiry_date ?? null,
        verification_status: 'PENDING',
        is_sensitive: sensitive,
        uploaded_by: actorUserId,
      }),
    );
  }

  async verifyDocument(companyId: string, docId: string, actorUserId: string) {
    const doc = await this.docRepo.findOne({ where: { id: docId, company_id: companyId } });
    if (!doc) throw new NotFoundException('Document not found');
    if (doc.uploaded_by === actorUserId) {
      throw new ForbiddenException('Segregation of Duties: uploader cannot verify their own document');
    }
    doc.verification_status = 'VERIFIED';
    doc.verified_by = actorUserId;
    return this.docRepo.save(doc);
  }

  async createAgreement(companyId: string, actorUserId: string, dto: CreateM11AgreementDto) {
    if (new Date(dto.end_date) <= new Date(dto.start_date)) {
      throw new BadRequestException('Agreement end_date must be after start_date');
    }
    return this.agrRepo.save(
      this.agrRepo.create({
        company_id: companyId,
        agreement_code: `AGR-${Date.now().toString(36).toUpperCase()}`,
        farmer_id: dto.farmer_id,
        agreement_type: dto.agreement_type,
        start_date: dto.start_date,
        end_date: dto.end_date,
        terms_summary: dto.terms_summary,
        status: 'ACTIVE',
        created_by: actorUserId,
      }),
    );
  }

  async decideVerification(
    companyId: string,
    farmerId: string,
    actorUserId: string,
    dto: DecideM11VerificationDto,
  ) {
    const farmer = await this.farmerRepo.findOne({
      where: { id: farmerId, company_id: companyId },
    });
    if (!farmer) throw new NotFoundException('Farmer not found');

    if (
      ['APPROVE', 'VERIFY'].includes(dto.action) &&
      farmer.created_by &&
      farmer.created_by === actorUserId
    ) {
      throw new ForbiddenException(
        'Segregation of Duties violation: registration creator cannot approve or verify their own farmer registration',
      );
    }

    if (['REJECT', 'RETURN_FOR_CORRECTION'].includes(dto.action) && !dto.reason?.trim()) {
      throw new BadRequestException(`Reason is mandatory for ${dto.action}`);
    }

    const prevStatus = farmer.verification_status || 'DRAFT';
    const nextMap: Record<string, string> = {
      SUBMIT: 'SUBMITTED',
      VERIFY: 'UNDER_REVIEW',
      APPROVE: 'ACTIVE',
      REJECT: 'REJECTED',
      RETURN_FOR_CORRECTION: 'RETURNED',
    };
    const nextStatus = nextMap[dto.action];

    farmer.verification_status = nextStatus;
    if (dto.action === 'APPROVE') {
      farmer.status = 'active';
      farmer.verified_by = actorUserId;
      farmer.verified_at = new Date();
    }
    if (dto.reason) {
      farmer.verification_notes = dto.reason;
    }
    await this.farmerRepo.save(farmer);

    const log = await this.verLogRepo.save(
      this.verLogRepo.create({
        company_id: companyId,
        farmer_id: farmer.id,
        action: dto.action,
        previous_status: prevStatus,
        new_status: nextStatus,
        actor_user_id: actorUserId,
        reason: dto.reason ?? null,
      }),
    );

    await this.auditSecurity.recordSecurityEvent(companyId, actorUserId, {
      category: 'APPROVAL',
      severity: 'LOW',
      outcome: 'SUCCESS',
      module_code: 'M11',
      entity_type: 'farmers',
      entity_id: farmer.id,
      previous_values_json: { verification_status: prevStatus },
      new_values_json: { verification_status: nextStatus },
      summary: `Farmer ${farmer.farmer_code} verification ${dto.action}: ${prevStatus} -> ${nextStatus}`,
    });

    return { farmer, log };
  }

  /**
   * Read-only integration with M13 (paddy_purchases) and M16 (farmer_payments).
   * M11 NEVER edits or posts financial/procurement transactions.
   */
  async getFarmerReadOnlySummary(companyId: string, farmerId: string) {
    const [purchaseRow] = await this.dataSource
      .query(
        `SELECT
           COUNT(*) AS total_purchases,
           COALESCE(SUM(net_weight_kg), 0) AS total_purchased_kg,
           COALESCE(SUM(total_amount), 0) AS total_purchase_value_lkr
         FROM paddy_purchases
         WHERE company_id = ? AND farmer_id = ? AND deleted_at IS NULL`,
        [companyId, farmerId],
      )
      .catch(() => [
        { total_purchases: 0, total_purchased_kg: 0, total_purchase_value_lkr: 0 },
      ]);

    const [paymentRow] = await this.dataSource
      .query(
        `SELECT
           COUNT(*) AS total_payments,
           COALESCE(SUM(amount), 0) AS total_paid_lkr
         FROM farmer_payments
         WHERE company_id = ? AND farmer_id = ? AND deleted_at IS NULL`,
        [companyId, farmerId],
      )
      .catch(() => [{ total_payments: 0, total_paid_lkr: 0 }]);

    const purchasedLkr = Number(purchaseRow?.total_purchase_value_lkr ?? 0);
    const paidLkr = Number(paymentRow?.total_paid_lkr ?? 0);

    return {
      read_only_source: 'M13_PROCUREMENT_AND_M16_SETTLEMENTS',
      total_purchases: Number(purchaseRow?.total_purchases ?? 0),
      total_purchased_kg: Number(purchaseRow?.total_purchased_kg ?? 0),
      total_purchase_value_lkr: purchasedLkr,
      total_payments: Number(paymentRow?.total_payments ?? 0),
      total_paid_lkr: paidLkr,
      outstanding_payable_lkr: Number((purchasedLkr - paidLkr).toFixed(2)),
    };
  }

  async getDashboard(companyId: string) {
    const [farmers, farms, seasons, cultivations, documents, agreements, verificationLogs] =
      await Promise.all([
        this.farmerRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 200 }),
        this.farmRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 200 }),
        this.seasonRepo.find({ where: { company_id: companyId }, order: { season_year: 'DESC' } }),
        this.cultRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
        this.docRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
        this.agrRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 100 }),
        this.verLogRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' }, take: 50 }),
      ]);

    const totalForecastKg = cultivations.reduce(
      (sum, c) => sum + Number(c.expected_quantity_kg || 0),
      0,
    );
    const totalActualHarvestKg = cultivations.reduce(
      (sum, c) => sum + Number(c.actual_harvest_kg || 0),
      0,
    );
    const totalCultivatedExtent = cultivations.reduce(
      (sum, c) => sum + Number(c.cultivated_extent || 0),
      0,
    );

    // Variety-wise forecast aggregation
    const varietyMap = new Map<string, { variety: string; forecast_kg: number; actual_kg: number; records: number }>();
    for (const c of cultivations) {
      const cur = varietyMap.get(c.paddy_variety) || {
        variety: c.paddy_variety,
        forecast_kg: 0,
        actual_kg: 0,
        records: 0,
      };
      cur.forecast_kg += Number(c.expected_quantity_kg || 0);
      cur.actual_kg += Number(c.actual_harvest_kg || 0);
      cur.records += 1;
      varietyMap.set(c.paddy_variety, cur);
    }

    return {
      planning_disclaimer:
        'Harvest forecasts are planning estimates only and never create purchases, stock balances, or farmer payables.',
      summary: {
        total_farmers: farmers.length,
        active_farmers: farmers.filter((f) => f.status === 'active').length,
        pending_verification: farmers.filter((f) =>
          ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RETURNED'].includes(f.verification_status),
        ).length,
        total_farms: farms.length,
        leased_or_shared_farms: farms.filter((f) => f.ownership_arrangement !== 'OWNED').length,
        total_cultivated_extent: Number(totalCultivatedExtent.toFixed(2)),
        total_forecast_kg: Number(totalForecastKg.toFixed(2)),
        total_actual_harvest_kg: Number(totalActualHarvestKg.toFixed(2)),
        active_agreements: agreements.filter((a) => a.status === 'ACTIVE').length,
        pending_documents: documents.filter((d) => d.verification_status === 'PENDING').length,
      },
      variety_forecast: Array.from(varietyMap.values()),
      seasons,
      cultivations,
      documents,
      agreements,
      verification_logs: verificationLogs,
    };
  }
}
