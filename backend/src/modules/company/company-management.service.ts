import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import { CompanyEntity, MillEntity } from './entities/company.entity.js';
import {
  CompanyAddressEntity,
  CompanyApprovalRequestEntity,
  CompanyBrandingEntity,
  CompanyBusinessActivityEntity,
  CompanyContactEntity,
  CompanyDirectorEntity,
  CompanyDocumentEntity,
  CompanyDocumentVersionEntity,
  CompanyFinancialSettingsEntity,
  CompanyLegalDetailsEntity,
  CompanyOwnershipHistoryEntity,
  CompanyShareholderEntity,
  CompanyStatusHistoryEntity,
} from './entities/company-profile.entity.js';
import {
  AddDocumentVersionDto,
  CreateBusinessActivityDto,
  CreateCompanyAddressDto,
  CreateCompanyContactDto,
  CreateDirectorDto,
  CreateShareholderDto,
  RegisterM01CompanyDto,
  UploadCompanyDocumentDto,
  UpsertBrandingDto,
  UpsertFinancialIdentityDto,
  UpsertLegalDetailsDto,
} from './dto/company-profile.dto.js';

export const ALLOWED_DOCUMENT_MIMES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

@Injectable()
export class CompanyManagementService {
  constructor(
    private readonly auditService: AuditService,
    @InjectRepository(CompanyEntity)
    private readonly companyRepo: Repository<CompanyEntity>,
    @InjectRepository(MillEntity)
    private readonly millRepo: Repository<MillEntity>,
    @InjectRepository(CompanyLegalDetailsEntity)
    private readonly legalRepo: Repository<CompanyLegalDetailsEntity>,
    @InjectRepository(CompanyAddressEntity)
    private readonly addressRepo: Repository<CompanyAddressEntity>,
    @InjectRepository(CompanyContactEntity)
    private readonly contactRepo: Repository<CompanyContactEntity>,
    @InjectRepository(CompanyDirectorEntity)
    private readonly directorRepo: Repository<CompanyDirectorEntity>,
    @InjectRepository(CompanyShareholderEntity)
    private readonly shareholderRepo: Repository<CompanyShareholderEntity>,
    @InjectRepository(CompanyOwnershipHistoryEntity)
    private readonly ownershipHistoryRepo: Repository<CompanyOwnershipHistoryEntity>,
    @InjectRepository(CompanyDocumentEntity)
    private readonly docRepo: Repository<CompanyDocumentEntity>,
    @InjectRepository(CompanyDocumentVersionEntity)
    private readonly docVersionRepo: Repository<CompanyDocumentVersionEntity>,
    @InjectRepository(CompanyBrandingEntity)
    private readonly brandingRepo: Repository<CompanyBrandingEntity>,
    @InjectRepository(CompanyBusinessActivityEntity)
    private readonly activityRepo: Repository<CompanyBusinessActivityEntity>,
    @InjectRepository(CompanyFinancialSettingsEntity)
    private readonly financialRepo: Repository<CompanyFinancialSettingsEntity>,
    @InjectRepository(CompanyStatusHistoryEntity)
    private readonly statusHistoryRepo: Repository<CompanyStatusHistoryEntity>,
    @InjectRepository(CompanyApprovalRequestEntity)
    private readonly approvalReqRepo: Repository<CompanyApprovalRequestEntity>,
  ) {}

  private validateDocumentFile(mimeType: string, sizeBytes: number) {
    if (!ALLOWED_DOCUMENT_MIMES.includes(mimeType)) {
      throw new BadRequestException(
        `Unsupported document MIME type '${mimeType}'. Allowed: PDF, PNG, JPEG, DOCX, XLSX.`,
      );
    }
    if (sizeBytes > MAX_DOCUMENT_SIZE_BYTES) {
      throw new BadRequestException(
        `Document exceeds maximum allowed size of 10 MB (${sizeBytes} bytes).`,
      );
    }
  }

  // ==================== 1. Dashboard & Directory ====================

  async getDashboardOverview() {
    const [companies, pendingApprovals, docs] = await Promise.all([
      this.companyRepo.find({ order: { created_at: 'DESC' } }),
      this.approvalReqRepo.find({ where: { status: 'PENDING' }, order: { created_at: 'DESC' } }),
      this.docRepo.find(),
    ]);

    const today = new Date();
    const expiringDocs = docs.filter((d) => {
      if (!d.expiry_date) return false;
      const exp = new Date(d.expiry_date);
      const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= (d.renewal_reminder_days || 30);
    });

    const byStatus: Record<string, number> = {};
    for (const c of companies) {
      const s = (c.status || 'ACTIVE').toUpperCase();
      byStatus[s] = (byStatus[s] || 0) + 1;
    }

    return {
      total_companies: companies.length,
      by_status: byStatus,
      pending_approvals_count: pendingApprovals.length,
      expiring_documents_count: expiringDocs.length,
      pending_approvals: pendingApprovals.slice(0, 10),
    };
  }

  async listDirectory(params: { search?: string; status?: string; page?: number; limit?: number }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const qb = this.companyRepo.createQueryBuilder('c').orderBy('c.created_at', 'DESC');

    if (params.status) {
      qb.andWhere('UPPER(c.status) = :status', { status: params.status.toUpperCase() });
    }
    if (params.search?.trim()) {
      const q = `%${params.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(c.name) LIKE :q OR LOWER(COALESCE(c.legal_name, "")) LIKE :q OR LOWER(COALESCE(c.registration_number, "")) LIKE :q OR LOWER(COALESCE(c.company_code, "")) LIKE :q)',
        { q },
      );
    }

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit };
  }

  // ==================== 2. Company Registration ====================

  async registerCompany(dto: RegisterM01CompanyDto, userId: string): Promise<CompanyEntity> {
    const country = (dto.country || 'Sri Lanka').trim();
    const regNo = dto.registration_number.trim();

    const dupReg = await this.companyRepo.findOne({
      where: { registration_number: regNo, country },
    });
    if (dupReg) {
      throw new ConflictException(
        `Registration number '${regNo}' already exists in ${country} (${dupReg.company_code || dupReg.name})`,
      );
    }

    const dupName = await this.companyRepo.findOne({ where: { name: dto.legal_name.trim() } });
    if (dupName) {
      throw new ConflictException(`Company name '${dto.legal_name}' already exists`);
    }

    const count = await this.companyRepo.count();
    const companyCode = `CMP-${String(count + 1).padStart(5, '0')}`;

    const company = this.companyRepo.create({
      company_code: companyCode,
      name: dto.legal_name.trim(),
      legal_name: dto.legal_name.trim(),
      trading_name: dto.trading_name?.trim() || null,
      company_type: dto.company_type,
      registration_number: regNo,
      registration_date: dto.registration_date || null,
      country,
      industry: dto.industry || 'Rice Milling & Grain Processing',
      main_business_activity: dto.main_business_activity || null,
      tin_number: dto.tin_number || null,
      vat_number: dto.vat_number || null,
      svat_number: dto.svat_number || null,
      address: dto.address || '',
      phone: dto.phone || '',
      email: dto.email || '',
      website: dto.website || null,
      currency: dto.currency || 'LKR',
      status: 'DRAFT',
      submitted_by: userId,
    });

    const saved = await this.companyRepo.save(company);

    await this.statusHistoryRepo.save(
      this.statusHistoryRepo.create({
        company_id: saved.id,
        previous_status: null,
        new_status: 'DRAFT',
        reason: 'Initial company registration created',
        changed_by: userId,
      }),
    );

    await this.auditService.logAction({
      user_id: userId,
      action: 'company_register',
      entity_type: 'Company',
      entity_id: saved.id,
      new_values: {
        company_code: saved.company_code,
        legal_name: saved.legal_name,
        registration_number: saved.registration_number,
        status: saved.status,
      },
      reason: 'M01 legal company registration',
    });

    return saved;
  }

  // ==================== 3. Complete Company Profile ====================

  async getCompanyProfile(companyId: string) {
    const company = await this.companyRepo.findOne({ where: { id: companyId } });
    if (!company) throw new NotFoundException('Company not found');

    const [
      mills,
      legal,
      addresses,
      contacts,
      directors,
      shareholders,
      ownershipHistory,
      documents,
      branding,
      activities,
      financialIdentity,
      statusHistory,
      approvals,
    ] = await Promise.all([
      this.millRepo.find({ where: { company_id: companyId } }),
      this.legalRepo.findOne({ where: { company_id: companyId } }),
      this.addressRepo.find({ where: { company_id: companyId }, order: { is_primary: 'DESC' } }),
      this.contactRepo.find({ where: { company_id: companyId }, order: { is_primary: 'DESC' } }),
      this.directorRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
      this.shareholderRepo.find({ where: { company_id: companyId }, order: { ownership_percentage: 'DESC' } }),
      this.ownershipHistoryRepo.find({ where: { company_id: companyId }, order: { recorded_at: 'DESC' } }),
      this.docRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
      this.brandingRepo.findOne({ where: { company_id: companyId } }),
      this.activityRepo.find({ where: { company_id: companyId }, order: { is_primary: 'DESC' } }),
      this.financialRepo.findOne({ where: { company_id: companyId } }),
      this.statusHistoryRepo.find({ where: { company_id: companyId }, order: { changed_at: 'DESC' } }),
      this.approvalReqRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } }),
    ]);

    const totalOwnershipPercent = shareholders
      .filter((s) => s.status === 'ACTIVE')
      .reduce((acc, s) => acc + Number(s.ownership_percentage), 0);

    return {
      company,
      mills_count: mills.length,
      legal_details: legal,
      addresses,
      contacts,
      directors,
      shareholders,
      total_active_ownership_percent: Number(totalOwnershipPercent.toFixed(3)),
      ownership_history: ownershipHistory,
      documents,
      branding,
      business_activities: activities,
      financial_identity: financialIdentity,
      status_history: statusHistory,
      approval_requests: approvals,
    };
  }

  // ==================== 4. Legal, Address, Contact, Activity, Branding, Financial ====================

  async upsertLegalDetails(companyId: string, dto: UpsertLegalDetailsDto, userId: string) {
    let record = await this.legalRepo.findOne({ where: { company_id: companyId } });
    if (!record) {
      record = this.legalRepo.create({ company_id: companyId });
    }
    if (dto.jurisdiction !== undefined) record.jurisdiction = dto.jurisdiction;
    if (dto.registrar_name !== undefined) record.registrar_name = dto.registrar_name;
    if (dto.incorporation_certificate_no !== undefined) {
      record.incorporation_certificate_no = dto.incorporation_certificate_no;
    }
    if (dto.authorized_capital_lkr !== undefined) {
      record.authorized_capital_lkr = Number(dto.authorized_capital_lkr).toFixed(2);
    }
    if (dto.issued_capital_lkr !== undefined) {
      record.issued_capital_lkr = Number(dto.issued_capital_lkr).toFixed(2);
    }
    if (dto.company_secretary !== undefined) record.company_secretary = dto.company_secretary;
    if (dto.legal_notes !== undefined) record.legal_notes = dto.legal_notes;
    record.updated_by = userId;
    return this.legalRepo.save(record);
  }

  async addAddress(companyId: string, dto: CreateCompanyAddressDto) {
    return this.addressRepo.save(
      this.addressRepo.create({
        company_id: companyId,
        address_type: dto.address_type,
        address_line_1: dto.address_line_1,
        address_line_2: dto.address_line_2 || null,
        city: dto.city,
        district: dto.district || null,
        province: dto.province || null,
        postal_code: dto.postal_code || null,
        country: dto.country || 'Sri Lanka',
        is_primary: Boolean(dto.is_primary),
      }),
    );
  }

  async addContact(companyId: string, dto: CreateCompanyContactDto) {
    return this.contactRepo.save(
      this.contactRepo.create({
        company_id: companyId,
        contact_type: dto.contact_type,
        contact_name: dto.contact_name,
        designation: dto.designation || null,
        phone: dto.phone || null,
        mobile: dto.mobile || null,
        email: dto.email || null,
        is_primary: Boolean(dto.is_primary),
      }),
    );
  }

  async addBusinessActivity(companyId: string, dto: CreateBusinessActivityDto) {
    return this.activityRepo.save(
      this.activityRepo.create({
        company_id: companyId,
        activity_code: dto.activity_code.trim().toUpperCase(),
        activity_name: dto.activity_name.trim(),
        category: dto.category,
        is_primary: Boolean(dto.is_primary),
        license_number: dto.license_number || null,
        status: 'ACTIVE',
      }),
    );
  }

  async upsertBranding(companyId: string, dto: UpsertBrandingDto, userId: string) {
    let record = await this.brandingRepo.findOne({ where: { company_id: companyId } });
    if (!record) {
      record = this.brandingRepo.create({ company_id: companyId });
    }
    Object.assign(record, {
      ...(dto.logo_url !== undefined && { logo_url: dto.logo_url }),
      ...(dto.primary_color !== undefined && { primary_color: dto.primary_color }),
      ...(dto.accent_color !== undefined && { accent_color: dto.accent_color }),
      ...(dto.letterhead_header !== undefined && { letterhead_header: dto.letterhead_header }),
      ...(dto.letterhead_footer !== undefined && { letterhead_footer: dto.letterhead_footer }),
      ...(dto.invoice_footer !== undefined && { invoice_footer: dto.invoice_footer }),
      ...(dto.quotation_footer !== undefined && { quotation_footer: dto.quotation_footer }),
      ...(dto.po_footer !== undefined && { po_footer: dto.po_footer }),
      ...(dto.delivery_note_footer !== undefined && { delivery_note_footer: dto.delivery_note_footer }),
      ...(dto.email_signature !== undefined && { email_signature: dto.email_signature }),
      updated_by: userId,
    });
    return this.brandingRepo.save(record);
  }

  async upsertFinancialIdentity(companyId: string, dto: UpsertFinancialIdentityDto, userId: string) {
    let record = await this.financialRepo.findOne({ where: { company_id: companyId } });
    if (!record) {
      record = this.financialRepo.create({ company_id: companyId, accounting_module_ref: 'M36' });
    }
    Object.assign(record, {
      ...(dto.base_currency !== undefined && { base_currency: dto.base_currency }),
      ...(dto.fiscal_year_start_month !== undefined && { fiscal_year_start_month: dto.fiscal_year_start_month }),
      ...(dto.fiscal_year_end_month !== undefined && { fiscal_year_end_month: dto.fiscal_year_end_month }),
      ...(dto.tax_regime_reference !== undefined && { tax_regime_reference: dto.tax_regime_reference }),
      ...(dto.billing_legal_name !== undefined && { billing_legal_name: dto.billing_legal_name }),
      ...(dto.billing_address !== undefined && { billing_address: dto.billing_address }),
      ...(dto.reporting_entity_code !== undefined && { reporting_entity_code: dto.reporting_entity_code }),
      updated_by: userId,
    });
    return this.financialRepo.save(record);
  }

  // ==================== 5. Directors & Ownership (No Auto-User Creation) ====================

  async addDirector(companyId: string, dto: CreateDirectorDto, userId: string) {
    const saved = await this.directorRepo.save(
      this.directorRepo.create({
        company_id: companyId,
        full_name: dto.full_name.trim(),
        nic_or_passport: dto.nic_or_passport.trim(),
        designation: dto.designation || 'Director',
        appointment_date: dto.appointment_date,
        resignation_date: dto.resignation_date || null,
        is_authorized_signatory: Boolean(dto.is_authorized_signatory),
        signing_limit_lkr:
          dto.signing_limit_lkr !== undefined ? Number(dto.signing_limit_lkr).toFixed(2) : null,
        status: dto.resignation_date ? 'RESIGNED' : 'ACTIVE',
        notes: dto.notes || null,
        created_by: userId,
      }),
    );

    await this.auditService.logAction({
      user_id: userId,
      action: 'company_add_director',
      entity_type: 'CompanyDirector',
      entity_id: saved.id,
      new_values: { company_id: companyId, full_name: saved.full_name, designation: saved.designation },
      reason: 'Director appointed (no ERP user account auto-created)',
    });

    return saved;
  }

  async addShareholder(companyId: string, dto: CreateShareholderDto, userId: string) {
    const activeShareholders = await this.shareholderRepo.find({
      where: { company_id: companyId, status: 'ACTIVE' },
    });
    const currentTotal = activeShareholders.reduce(
      (sum, s) => sum + Number(s.ownership_percentage),
      0,
    );
    const nextTotal = Number((currentTotal + Number(dto.ownership_percentage)).toFixed(3));
    if (nextTotal > 100.0) {
      throw new BadRequestException(
        `Total active ownership cannot exceed 100.000% (current ${currentTotal.toFixed(3)}% + ${dto.ownership_percentage}% = ${nextTotal}%)`,
      );
    }

    const saved = await this.shareholderRepo.save(
      this.shareholderRepo.create({
        company_id: companyId,
        shareholder_name: dto.shareholder_name.trim(),
        shareholder_type: dto.shareholder_type,
        nic_or_reg_no: dto.nic_or_reg_no.trim(),
        share_class: dto.share_class || 'ORDINARY',
        shares_held: dto.shares_held,
        ownership_percentage: Number(dto.ownership_percentage).toFixed(3),
        effective_from: dto.effective_from,
        status: 'ACTIVE',
        created_by: userId,
      }),
    );

    await this.ownershipHistoryRepo.save(
      this.ownershipHistoryRepo.create({
        company_id: companyId,
        shareholder_id: saved.id,
        change_type: 'ALLOTMENT',
        previous_percentage: '0.000',
        new_percentage: saved.ownership_percentage,
        reason: dto.reason || 'Initial share allotment',
        recorded_by: userId,
      }),
    );

    return saved;
  }

  // ==================== 6. Immutable Versioned Documents ====================

  async uploadDocument(companyId: string, dto: UploadCompanyDocumentDto, userId: string) {
    this.validateDocumentFile(dto.mime_type, dto.file_size_bytes);

    const count = await this.docRepo.count({ where: { company_id: companyId } });
    const docCode = `DOC-${String(count + 1).padStart(4, '0')}`;

    const doc = await this.docRepo.save(
      this.docRepo.create({
        company_id: companyId,
        document_code: docCode,
        category: dto.category,
        title: dto.title.trim(),
        current_version: 1,
        expiry_date: dto.expiry_date || null,
        renewal_reminder_days: dto.renewal_reminder_days ?? 30,
        verification_status: 'PENDING',
        restricted_access: Boolean(dto.restricted_access),
        created_by: userId,
      }),
    );

    const version = await this.docVersionRepo.save(
      this.docVersionRepo.create({
        company_id: companyId,
        document_id: doc.id,
        version_number: 1,
        file_name: dto.file_name,
        mime_type: dto.mime_type,
        file_size_bytes: dto.file_size_bytes,
        storage_ref: dto.storage_ref,
        checksum_sha256: dto.checksum_sha256 || null,
        uploaded_by: userId,
      }),
    );

    return { document: doc, version };
  }

  async addDocumentVersion(
    companyId: string,
    documentId: string,
    dto: AddDocumentVersionDto,
    userId: string,
  ) {
    this.validateDocumentFile(dto.mime_type, dto.file_size_bytes);
    const doc = await this.docRepo.findOne({ where: { id: documentId, company_id: companyId } });
    if (!doc) throw new NotFoundException('Company document not found');

    const nextVer = doc.current_version + 1;
    doc.current_version = nextVer;
    doc.verification_status = 'PENDING';
    await this.docRepo.save(doc);

    const version = await this.docVersionRepo.save(
      this.docVersionRepo.create({
        company_id: companyId,
        document_id: doc.id,
        version_number: nextVer,
        file_name: dto.file_name,
        mime_type: dto.mime_type,
        file_size_bytes: dto.file_size_bytes,
        storage_ref: dto.storage_ref,
        checksum_sha256: dto.checksum_sha256 || null,
        uploaded_by: userId,
      }),
    );

    return { document: doc, version };
  }

  async verifyDocument(companyId: string, documentId: string, verifierUserId: string) {
    const doc = await this.docRepo.findOne({ where: { id: documentId, company_id: companyId } });
    if (!doc) throw new NotFoundException('Company document not found');
    if (doc.created_by === verifierUserId) {
      throw new ForbiddenException(
        'Segregation of duties violation: uploader cannot self-verify a legal document',
      );
    }
    doc.verification_status = 'VERIFIED';
    doc.verified_by = verifierUserId;
    doc.verified_at = new Date();
    return this.docRepo.save(doc);
  }

  // ==================== 7. Lifecycle & SoD Approval Workflow ====================

  async submitForApproval(companyId: string, reason: string, userId: string) {
    const company = await this.companyRepo.findOne({ where: { id: companyId } });
    if (!company) throw new NotFoundException('Company not found');
    if (company.status.toUpperCase() !== 'DRAFT') {
      throw new BadRequestException(`Only DRAFT companies can be submitted (current: ${company.status})`);
    }

    const prev = company.status;
    company.status = 'PENDING_APPROVAL';
    company.submitted_by = userId;
    await this.companyRepo.save(company);

    const req = await this.approvalReqRepo.save(
      this.approvalReqRepo.create({
        company_id: companyId,
        request_type: 'REGISTRATION',
        target_status: 'ACTIVE',
        reason,
        status: 'PENDING',
        submitted_by: userId,
      }),
    );

    await this.statusHistoryRepo.save(
      this.statusHistoryRepo.create({
        company_id: companyId,
        previous_status: prev,
        new_status: 'PENDING_APPROVAL',
        reason,
        approval_reference: req.id,
        changed_by: userId,
      }),
    );

    return { company, approval_request: req };
  }

  async approveCompany(companyId: string, reason: string, approverUserId: string) {
    const company = await this.companyRepo.findOne({ where: { id: companyId } });
    if (!company) throw new NotFoundException('Company not found');
    if (company.status.toUpperCase() !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Company must be PENDING_APPROVAL to approve (current: ${company.status})`);
    }
    if (company.submitted_by === approverUserId) {
      throw new ForbiddenException(
        'Segregation of duties violation: submitter cannot self-approve company registration',
      );
    }

    const prev = company.status;
    company.status = 'ACTIVE';
    company.approved_by = approverUserId;
    company.approved_at = new Date();
    await this.companyRepo.save(company);

    const pendingReq = await this.approvalReqRepo.findOne({
      where: { company_id: companyId, status: 'PENDING' },
      order: { created_at: 'DESC' },
    });
    if (pendingReq) {
      pendingReq.status = 'APPROVED';
      pendingReq.reviewed_by = approverUserId;
      pendingReq.reviewed_at = new Date();
      pendingReq.review_notes = reason;
      await this.approvalReqRepo.save(pendingReq);
    }

    await this.statusHistoryRepo.save(
      this.statusHistoryRepo.create({
        company_id: companyId,
        previous_status: prev,
        new_status: 'ACTIVE',
        reason,
        approval_reference: pendingReq?.id || null,
        changed_by: approverUserId,
      }),
    );

    await this.auditService.logAction({
      user_id: approverUserId,
      action: 'company_approve',
      entity_type: 'Company',
      entity_id: companyId,
      old_values: { status: prev },
      new_values: { status: 'ACTIVE' },
      reason,
    });

    return company;
  }

  async changeLifecycleStatus(
    companyId: string,
    targetStatus: 'SUSPENDED' | 'ACTIVE' | 'CLOSED' | 'DRAFT',
    reason: string,
    userId: string,
  ) {
    const company = await this.companyRepo.findOne({ where: { id: companyId } });
    if (!company) throw new NotFoundException('Company not found');
    if (company.status.toUpperCase() === 'CLOSED') {
      throw new BadRequestException('A CLOSED company cannot be modified; historical records are preserved read-only');
    }

    const prev = company.status;
    company.status = targetStatus;
    await this.companyRepo.save(company);

    await this.statusHistoryRepo.save(
      this.statusHistoryRepo.create({
        company_id: companyId,
        previous_status: prev,
        new_status: targetStatus,
        reason,
        changed_by: userId,
      }),
    );

    await this.auditService.logAction({
      user_id: userId,
      action: `company_status_${targetStatus.toLowerCase()}`,
      entity_type: 'Company',
      entity_id: companyId,
      old_values: { status: prev },
      new_values: { status: targetStatus },
      reason,
    });

    return company;
  }
}
