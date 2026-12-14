import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  EmployeeAdvanceEntity,
  EmployeeDocumentEntity,
  EmployeeLoanEntity,
  EmployeePerformanceReviewEntity,
} from './entities/hr-extended.entity.js';
import {
  CreateEmployeeAdvanceDto,
  CreateEmployeeLoanDto,
  CreatePerformanceReviewDto,
  RecordLoanRepaymentDto,
  UploadEmployeeDocumentDto,
} from './dto/hr-extended.dto.js';

const ALLOWED_HR_MIMES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX_HR_DOC_SIZE = 10 * 1024 * 1024;

@Injectable()
export class HrExtendedService {
  constructor(
    @InjectRepository(EmployeeAdvanceEntity)
    private readonly advanceRepo: Repository<EmployeeAdvanceEntity>,
    @InjectRepository(EmployeeLoanEntity)
    private readonly loanRepo: Repository<EmployeeLoanEntity>,
    @InjectRepository(EmployeePerformanceReviewEntity)
    private readonly perfRepo: Repository<EmployeePerformanceReviewEntity>,
    @InjectRepository(EmployeeDocumentEntity)
    private readonly docRepo: Repository<EmployeeDocumentEntity>,
  ) {}

  // ==================== Advances ====================

  async listAdvances(companyId: string) {
    return this.advanceRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } });
  }

  async createAdvance(companyId: string, userId: string, dto: CreateEmployeeAdvanceDto) {
    const count = await this.advanceRepo.count({ where: { company_id: companyId } });
    const code = `ADV-${String(count + 1).padStart(5, '0')}`;
    return this.advanceRepo.save(
      this.advanceRepo.create({
        company_id: companyId,
        advance_code: code,
        employee_id: dto.employee_id,
        request_date: dto.request_date,
        amount_lkr: Number(dto.amount_lkr).toFixed(2),
        recovered_lkr: '0.00',
        reason: dto.reason,
        status: 'PENDING_APPROVAL',
        submitted_by: userId,
      }),
    );
  }

  async approveAdvance(companyId: string, id: string, approverUserId: string) {
    const adv = await this.advanceRepo.findOneBy({ id, company_id: companyId });
    if (!adv) throw new NotFoundException('Employee advance not found');
    if (adv.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Advance is already ${adv.status}`);
    }
    if (adv.submitted_by === approverUserId) {
      throw new ForbiddenException('Segregation of duties violation: submitter cannot self-approve salary advance');
    }
    adv.status = 'APPROVED';
    adv.approved_by = approverUserId;
    adv.approved_at = new Date();
    return this.advanceRepo.save(adv);
  }

  // ==================== Loans ====================

  async listLoans(companyId: string) {
    return this.loanRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } });
  }

  async createLoan(companyId: string, userId: string, dto: CreateEmployeeLoanDto) {
    if (dto.monthly_installment_lkr > dto.principal_lkr) {
      throw new BadRequestException('Monthly installment cannot exceed loan principal');
    }
    const count = await this.loanRepo.count({ where: { company_id: companyId } });
    const code = `LON-${String(count + 1).padStart(5, '0')}`;
    return this.loanRepo.save(
      this.loanRepo.create({
        company_id: companyId,
        loan_code: code,
        employee_id: dto.employee_id,
        start_date: dto.start_date,
        principal_lkr: Number(dto.principal_lkr).toFixed(2),
        monthly_installment_lkr: Number(dto.monthly_installment_lkr).toFixed(2),
        remaining_balance_lkr: Number(dto.principal_lkr).toFixed(2),
        purpose: dto.purpose,
        status: 'PENDING_APPROVAL',
        submitted_by: userId,
      }),
    );
  }

  async approveLoan(companyId: string, id: string, approverUserId: string) {
    const loan = await this.loanRepo.findOneBy({ id, company_id: companyId });
    if (!loan) throw new NotFoundException('Employee loan not found');
    if (loan.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Loan is already ${loan.status}`);
    }
    if (loan.submitted_by === approverUserId) {
      throw new ForbiddenException('Segregation of duties violation: submitter cannot self-approve employee loan');
    }
    loan.status = 'ACTIVE';
    loan.approved_by = approverUserId;
    loan.approved_at = new Date();
    return this.loanRepo.save(loan);
  }

  async recordLoanRepayment(companyId: string, id: string, dto: RecordLoanRepaymentDto) {
    const loan = await this.loanRepo.findOneBy({ id, company_id: companyId });
    if (!loan) throw new NotFoundException('Employee loan not found');
    if (loan.status !== 'ACTIVE') {
      throw new BadRequestException('Only ACTIVE loans can accept repayments');
    }
    const rem = Number(loan.remaining_balance_lkr);
    const pay = Number(dto.repayment_lkr);
    if (pay > rem) {
      throw new BadRequestException(`Repayment (LKR ${pay}) exceeds remaining balance (LKR ${rem})`);
    }
    const nextRem = Number((rem - pay).toFixed(2));
    loan.remaining_balance_lkr = nextRem.toFixed(2);
    if (nextRem <= 0) loan.status = 'CLOSED';
    return this.loanRepo.save(loan);
  }

  // ==================== Performance & Documents ====================

  async listPerformance(companyId: string) {
    return this.perfRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } });
  }

  async createPerformanceReview(companyId: string, reviewerId: string, dto: CreatePerformanceReviewDto) {
    return this.perfRepo.save(
      this.perfRepo.create({
        company_id: companyId,
        employee_id: dto.employee_id,
        review_period: dto.review_period,
        rating: Number(dto.rating).toFixed(2),
        strengths: dto.strengths || null,
        improvement_areas: dto.improvement_areas || null,
        reviewer_id: reviewerId,
      }),
    );
  }

  async listDocuments(companyId: string) {
    return this.docRepo.find({ where: { company_id: companyId }, order: { created_at: 'DESC' } });
  }

  async uploadDocument(companyId: string, userId: string, dto: UploadEmployeeDocumentDto) {
    if (!ALLOWED_HR_MIMES.includes(dto.mime_type)) {
      throw new BadRequestException('Unsupported HR document MIME type (allowed: PDF, PNG, JPEG)');
    }
    if (dto.file_size_bytes > MAX_HR_DOC_SIZE) {
      throw new BadRequestException('HR document exceeds 10 MB limit');
    }
    return this.docRepo.save(
      this.docRepo.create({
        company_id: companyId,
        employee_id: dto.employee_id,
        category: dto.category,
        title: dto.title.trim(),
        file_name: dto.file_name,
        mime_type: dto.mime_type,
        file_size_bytes: dto.file_size_bytes,
        storage_ref: dto.storage_ref,
        expiry_date: dto.expiry_date || null,
        uploaded_by: userId,
      }),
    );
  }
}
