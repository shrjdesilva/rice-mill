import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import {
  ChartOfAccountEntity,
  JournalEntryEntity,
  JournalLineEntity,
} from './entities/finance.entity.js';
import {
  CreateAccountDto,
  CreateJournalEntryDto,
} from './dto/finance.dto.js';
import { AuditService } from '../audit/audit.service.js';

const SRI_LANKAN_STARTER_COA: Array<{
  account_code: string;
  account_name: string;
  account_type: string;
  sub_type: string;
}> = [
  { account_code: '1000', account_name: 'Cash in Hand (LKR)', account_type: 'ASSET', sub_type: 'CASH' },
  { account_code: '1010', account_name: 'Bank Operating Account', account_type: 'ASSET', sub_type: 'BANK' },
  { account_code: '1100', account_name: 'Accounts Receivable – Shops', account_type: 'ASSET', sub_type: 'AR' },
  { account_code: '1200', account_name: 'Company Paddy Inventory', account_type: 'ASSET', sub_type: 'INVENTORY' },
  { account_code: '1210', account_name: 'Finished Rice Inventory', account_type: 'ASSET', sub_type: 'INVENTORY' },
  { account_code: '1220', account_name: 'By-Product Inventory', account_type: 'ASSET', sub_type: 'INVENTORY' },
  { account_code: '2000', account_name: 'Farmer Payables', account_type: 'LIABILITY', sub_type: 'FARMER_PAYABLE' },
  { account_code: '2010', account_name: 'Supplier Accounts Payable', account_type: 'LIABILITY', sub_type: 'AP' },
  { account_code: '2100', account_name: 'Configurable Tax Payable (VAT/SSCL)', account_type: 'LIABILITY', sub_type: 'TAX' },
  { account_code: '3000', account_name: 'Owner Equity & Retained Earnings', account_type: 'EQUITY', sub_type: 'EQUITY' },
  { account_code: '4000', account_name: 'Branded Rice Sales Revenue', account_type: 'REVENUE', sub_type: 'SALES' },
  { account_code: '4010', account_name: 'Bulk / Unbranded Rice Sales Revenue', account_type: 'REVENUE', sub_type: 'SALES' },
  { account_code: '4020', account_name: 'Customer Milling Service Revenue', account_type: 'REVENUE', sub_type: 'SALES' },
  { account_code: '4030', account_name: 'By-Product Sales Revenue', account_type: 'REVENUE', sub_type: 'SALES' },
  { account_code: '5000', account_name: 'Cost of Goods Sold (COGS)', account_type: 'EXPENSE', sub_type: 'COGS' },
  { account_code: '5100', account_name: 'Drying, Fuel & Electricity Expense', account_type: 'EXPENSE', sub_type: 'OPERATING_EXPENSE' },
  { account_code: '5200', account_name: 'Transport & Fleet Expense', account_type: 'EXPENSE', sub_type: 'OPERATING_EXPENSE' },
  { account_code: '5300', account_name: 'Mill Labour & Production Overheads', account_type: 'EXPENSE', sub_type: 'OPERATING_EXPENSE' },
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class FinanceService {
  constructor(
    @InjectRepository(ChartOfAccountEntity)
    private readonly accountRepository: Repository<ChartOfAccountEntity>,
    @InjectRepository(JournalEntryEntity)
    private readonly journalRepository: Repository<JournalEntryEntity>,
    @InjectRepository(JournalLineEntity)
    private readonly lineRepository: Repository<JournalLineEntity>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // ==================== CHART OF ACCOUNTS ====================

  async listAccounts(companyId: string): Promise<ChartOfAccountEntity[]> {
    return this.accountRepository.find({
      where: { company_id: companyId },
      order: { account_code: 'ASC' },
    });
  }

  async createAccount(companyId: string, actorUserId: string, dto: CreateAccountDto) {
    const code = dto.account_code.trim().toUpperCase();
    const existing = await this.accountRepository.findOne({
      where: { company_id: companyId, account_code: code },
    });
    if (existing) {
      throw new ConflictException(`Account code ${code} already exists`);
    }

    const saved = await this.accountRepository.save(
      this.accountRepository.create({
        company_id: companyId,
        account_code: code,
        account_name: dto.account_name.trim(),
        account_type: dto.account_type,
        sub_type: dto.sub_type?.trim() || 'GENERAL',
        is_system_account: false,
        status: 'active',
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'COA_ACCOUNT_CREATED',
      entity_type: 'chart_of_account',
      entity_id: saved.id,
      new_values: { account_code: saved.account_code, account_name: saved.account_name },
    });
    return saved;
  }

  async seedStarterCoa(
    companyId: string,
    actorUserId: string,
  ): Promise<{ created: number; total: number }> {
    let created = 0;
    for (const acc of SRI_LANKAN_STARTER_COA) {
      const existing = await this.accountRepository.findOne({
        where: { company_id: companyId, account_code: acc.account_code },
      });
      if (!existing) {
        await this.accountRepository.save(
          this.accountRepository.create({
            company_id: companyId,
            account_code: acc.account_code,
            account_name: acc.account_name,
            account_type: acc.account_type,
            sub_type: acc.sub_type,
            is_system_account: true,
            status: 'active',
          }),
        );
        created += 1;
      }
    }
    if (created > 0) {
      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'COA_STARTER_SEEDED',
        entity_type: 'chart_of_account',
        entity_id: companyId,
        new_values: { created, total: SRI_LANKAN_STARTER_COA.length },
      });
    }
    return { created, total: SRI_LANKAN_STARTER_COA.length };
  }

  // ==================== DOUBLE-ENTRY JOURNAL ENTRIES ====================

  async listJournalEntries(companyId: string): Promise<JournalEntryEntity[]> {
    return this.journalRepository.find({
      where: { company_id: companyId },
      relations: ['lines', 'lines.account'],
      order: { entry_date: 'DESC', created_at: 'DESC' },
      take: 100,
    });
  }

  async createJournalEntry(
    companyId: string,
    actorUserId: string,
    dto: CreateJournalEntryDto,
  ): Promise<JournalEntryEntity> {
    if (!dto.lines || dto.lines.length < 2) {
      throw new BadRequestException('Double-entry journal requires at least 2 lines');
    }

    let totalDebit = 0;
    let totalCredit = 0;

    for (const line of dto.lines) {
      const d = round2(line.debit_lkr);
      const c = round2(line.credit_lkr);
      if ((d > 0 && c > 0) || (d === 0 && c === 0)) {
        throw new BadRequestException(
          'Each journal line must have strictly either a positive debit or a positive credit',
        );
      }
      totalDebit = round2(totalDebit + d);
      totalCredit = round2(totalCredit + c);
    }

    if (totalDebit <= 0 || totalDebit !== totalCredit) {
      throw new BadRequestException(
        `Unbalanced journal entry: Total Debit (LKR ${totalDebit.toFixed(2)}) must equal Total Credit (LKR ${totalCredit.toFixed(2)})`,
      );
    }

    const accountIds = Array.from(new Set(dto.lines.map((l) => l.account_id)));
    const accounts = await this.accountRepository.findBy({
      id: In(accountIds),
      company_id: companyId,
    });
    if (accounts.length !== accountIds.length) {
      throw new NotFoundException('One or more chart-of-accounts IDs were not found in this company');
    }

    return this.dataSource.transaction(async (manager) => {
      const entryRepo = manager.getRepository(JournalEntryEntity);
      const lineRepo = manager.getRepository(JournalLineEntity);

      const count = await entryRepo.count({
        where: { company_id: companyId },
        withDeleted: true,
      });
      const entryNumber = `JE-${String(count + 1).padStart(5, '0')}`;

      const entry = await entryRepo.save(
        entryRepo.create({
          company_id: companyId,
          mill_id: dto.mill_id || null,
          entry_number: entryNumber,
          entry_date: dto.entry_date,
          reference_type: dto.reference_type || 'MANUAL',
          reference_id: dto.reference_id || null,
          description: dto.description.trim(),
          total_debit_lkr: totalDebit.toFixed(2),
          total_credit_lkr: totalCredit.toFixed(2),
          status: 'PENDING_APPROVAL',
          submitted_by: actorUserId,
        }),
      );

      const lineEntities = dto.lines.map((l) =>
        lineRepo.create({
          company_id: companyId,
          journal_entry_id: entry.id,
          account_id: l.account_id,
          debit_lkr: round2(l.debit_lkr).toFixed(2),
          credit_lkr: round2(l.credit_lkr).toFixed(2),
          line_description: l.line_description?.trim() || null,
        }),
      );
      entry.lines = await lineRepo.save(lineEntities);

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'JOURNAL_ENTRY_SUBMITTED',
        entity_type: 'journal_entry',
        entity_id: entry.id,
        new_values: {
          entry_number: entry.entry_number,
          total_debit_lkr: entry.total_debit_lkr,
          total_credit_lkr: entry.total_credit_lkr,
        },
      });
      return entry;
    });
  }

  async postJournalEntry(
    id: string,
    companyId: string,
    actorUserId: string,
  ): Promise<JournalEntryEntity> {
    const entry = await this.journalRepository.findOne({
      where: { id, company_id: companyId },
      relations: ['lines'],
    });
    if (!entry) throw new NotFoundException('Journal entry not found');
    if (entry.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException('Only PENDING_APPROVAL journals can be posted');
    }
    if (entry.submitted_by === actorUserId) {
      throw new ForbiddenException(
        'Segregation of duties: journal submitter cannot self-post to General Ledger',
      );
    }

    entry.status = 'POSTED';
    entry.approved_by = actorUserId;
    entry.posted_at = new Date();
    const saved = await this.journalRepository.save(entry);

    await this.auditService.logAction({
      user_id: actorUserId,
      action: 'JOURNAL_ENTRY_POSTED',
      entity_type: 'journal_entry',
      entity_id: saved.id,
      new_values: { status: 'POSTED', entry_number: saved.entry_number },
    });
    return saved;
  }

  async reverseJournalEntry(
    id: string,
    companyId: string,
    actorUserId: string,
    reason: string,
  ): Promise<JournalEntryEntity> {
    return this.dataSource.transaction(async (manager) => {
      const entryRepo = manager.getRepository(JournalEntryEntity);
      const lineRepo = manager.getRepository(JournalLineEntity);

      const original = await entryRepo.findOne({
        where: { id, company_id: companyId },
        relations: ['lines'],
        lock: { mode: 'pessimistic_write' },
      });
      if (!original) throw new NotFoundException('Journal entry not found');
      if (original.status !== 'POSTED') {
        throw new BadRequestException('Only POSTED journal entries can be reversed');
      }

      const count = await entryRepo.count({
        where: { company_id: companyId },
        withDeleted: true,
      });
      const reversalNumber = `JE-${String(count + 1).padStart(5, '0')}`;

      const reversal = await entryRepo.save(
        entryRepo.create({
          company_id: companyId,
          mill_id: original.mill_id,
          entry_number: reversalNumber,
          entry_date: new Date().toISOString().slice(0, 10),
          reference_type: 'REVERSAL',
          reference_id: original.id,
          description: `Reversal of ${original.entry_number}: ${reason.trim()}`,
          total_debit_lkr: original.total_credit_lkr,
          total_credit_lkr: original.total_debit_lkr,
          status: 'POSTED',
          submitted_by: actorUserId,
          approved_by: actorUserId,
          posted_at: new Date(),
          reversal_of_entry_id: original.id,
        }),
      );

      const reversedLines = (original.lines ?? []).map((l) =>
        lineRepo.create({
          company_id: companyId,
          journal_entry_id: reversal.id,
          account_id: l.account_id,
          debit_lkr: l.credit_lkr,
          credit_lkr: l.debit_lkr,
          line_description: `Reversal: ${l.line_description || ''}`.trim(),
        }),
      );
      reversal.lines = await lineRepo.save(reversedLines);

      original.status = 'REVERSED';
      await entryRepo.save(original);

      await this.auditService.logAction({
        user_id: actorUserId,
        action: 'JOURNAL_ENTRY_REVERSED',
        entity_type: 'journal_entry',
        entity_id: original.id,
        reason: reason.trim(),
        new_values: { reversal_entry_id: reversal.id, reversal_entry_number: reversal.entry_number },
      });
      return reversal;
    });
  }

  // ==================== FINANCIAL STATEMENTS (TRIAL BALANCE, P&L, BALANCE SHEET) ====================

  async getFinancialStatements(companyId: string) {
    const accounts = await this.accountRepository.find({
      where: { company_id: companyId },
      order: { account_code: 'ASC' },
    });

    const postedLines = await this.lineRepository
      .createQueryBuilder('line')
      .innerJoin('line.journal_entry', 'je')
      .where('line.company_id = :companyId', { companyId })
      .andWhere('je.status IN (:...statuses)', { statuses: ['POSTED', 'REVERSED'] })
      .getMany();

    const sumsByAcc = new Map<string, { debit: number; credit: number }>();
    for (const l of postedLines) {
      const prev = sumsByAcc.get(l.account_id) ?? { debit: 0, credit: 0 };
      sumsByAcc.set(l.account_id, {
        debit: round2(prev.debit + Number(l.debit_lkr)),
        credit: round2(prev.credit + Number(l.credit_lkr)),
      });
    }

    let grandDebit = 0;
    let grandCredit = 0;
    let totalRevenue = 0;
    let totalExpense = 0;
    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;

    const trialBalance = accounts.map((acc) => {
      const sums = sumsByAcc.get(acc.id) ?? { debit: 0, credit: 0 };
      grandDebit = round2(grandDebit + sums.debit);
      grandCredit = round2(grandCredit + sums.credit);

      // Normal balance sign by account type
      const isDebitNormal = acc.account_type === 'ASSET' || acc.account_type === 'EXPENSE';
      const balance = isDebitNormal
        ? round2(sums.debit - sums.credit)
        : round2(sums.credit - sums.debit);

      if (acc.account_type === 'REVENUE') totalRevenue = round2(totalRevenue + balance);
      if (acc.account_type === 'EXPENSE') totalExpense = round2(totalExpense + balance);
      if (acc.account_type === 'ASSET') totalAssets = round2(totalAssets + balance);
      if (acc.account_type === 'LIABILITY') totalLiabilities = round2(totalLiabilities + balance);
      if (acc.account_type === 'EQUITY') totalEquity = round2(totalEquity + balance);

      return {
        account_id: acc.id,
        account_code: acc.account_code,
        account_name: acc.account_name,
        account_type: acc.account_type,
        total_debit_lkr: sums.debit,
        total_credit_lkr: sums.credit,
        balance_lkr: balance,
      };
    });

    const netProfit = round2(totalRevenue - totalExpense);
    const totalEquityWithEarnings = round2(totalEquity + netProfit);
    const liabilitiesPlusEquity = round2(totalLiabilities + totalEquityWithEarnings);

    return {
      trial_balance: {
        rows: trialBalance,
        grand_total_debit_lkr: grandDebit,
        grand_total_credit_lkr: grandCredit,
        is_balanced: grandDebit === grandCredit,
      },
      profit_and_loss: {
        total_revenue_lkr: totalRevenue,
        total_expense_lkr: totalExpense,
        net_profit_lkr: netProfit,
      },
      balance_sheet: {
        total_assets_lkr: totalAssets,
        total_liabilities_lkr: totalLiabilities,
        total_equity_lkr: totalEquity,
        current_net_profit_lkr: netProfit,
        total_liabilities_and_equity_lkr: liabilitiesPlusEquity,
        is_balanced: totalAssets === liabilitiesPlusEquity,
      },
    };
  }

  // ==================== MANAGEMENT BUSINESS INTELLIGENCE (BI) ====================

  async getManagementBiOverview(companyId: string) {
    const [
      [procStats],
      [farmerPayStats],
      [prodStats],
      [salesStats],
      [receiptStats],
      [suspendedStats],
    ] = await Promise.all([
      this.dataSource.query(
        `SELECT COUNT(*) AS approved_purchases,
                COALESCE(SUM(payable_weight_kg), 0) AS total_paddy_kg,
                COALESCE(SUM(net_payable_lkr), 0) AS total_purchases_lkr
         FROM paddy_purchases
         WHERE company_id = ? AND status = 'APPROVED' AND deleted_at IS NULL`,
        [companyId],
      ),
      this.dataSource.query(
        `SELECT COALESCE(SUM(amount_lkr), 0) AS total_farmer_paid_lkr
         FROM farmer_payments
         WHERE company_id = ? AND status = 'APPROVED' AND deleted_at IS NULL`,
        [companyId],
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS total_batches,
                SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_batches,
                COALESCE(SUM(input_quantity_kg), 0) AS total_input_kg
         FROM production_batches
         WHERE company_id = ? AND deleted_at IS NULL`,
        [companyId],
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS invoice_count,
                COALESCE(SUM(gross_amount_lkr), 0) AS gross_invoiced_lkr,
                COALESCE(SUM(credited_amount_lkr), 0) AS credit_notes_lkr,
                COALESCE(SUM(outstanding_amount_lkr), 0) AS net_receivable_lkr
         FROM sales_invoices
         WHERE company_id = ? AND status != 'REVERSED' AND deleted_at IS NULL`,
        [companyId],
      ),
      this.dataSource.query(
        `SELECT COALESCE(SUM(amount_lkr), 0) AS total_collected_lkr
         FROM customer_receipts
         WHERE company_id = ? AND status = 'POSTED' AND deleted_at IS NULL`,
        [companyId],
      ),
      this.dataSource.query(
        `SELECT COUNT(*) AS suspended_credit_orders
         FROM sales_orders
         WHERE company_id = ? AND status = 'SUSPENDED_CREDIT' AND deleted_at IS NULL`,
        [companyId],
      ),
    ]);

    const totalPurchases = Number(procStats?.total_purchases_lkr ?? 0);
    const totalFarmerPaid = Number(farmerPayStats?.total_farmer_paid_lkr ?? 0);

    return {
      procurement: {
        approved_purchases_count: Number(procStats?.approved_purchases ?? 0),
        total_accepted_paddy_kg: round2(Number(procStats?.total_paddy_kg ?? 0)),
        total_purchases_lkr: round2(totalPurchases),
        total_farmer_paid_lkr: round2(totalFarmerPaid),
        net_farmer_payable_lkr: round2(totalPurchases - totalFarmerPaid),
      },
      production: {
        total_batches: Number(prodStats?.total_batches ?? 0),
        completed_batches: Number(prodStats?.completed_batches ?? 0),
        total_milled_input_kg: round2(Number(prodStats?.total_input_kg ?? 0)),
      },
      commercial: {
        invoice_count: Number(salesStats?.invoice_count ?? 0),
        gross_invoiced_lkr: round2(Number(salesStats?.gross_invoiced_lkr ?? 0)),
        credit_notes_lkr: round2(Number(salesStats?.credit_notes_lkr ?? 0)),
        total_collected_lkr: round2(Number(receiptStats?.total_collected_lkr ?? 0)),
        net_receivable_lkr: round2(Number(salesStats?.net_receivable_lkr ?? 0)),
        suspended_credit_orders: Number(suspendedStats?.suspended_credit_orders ?? 0),
      },
    };
  }
}
