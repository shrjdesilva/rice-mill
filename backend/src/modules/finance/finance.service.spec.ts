import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { FinanceService } from './finance.service.js';
import {
  JournalEntryEntity,
  JournalLineEntity,
} from './entities/finance.entity.js';

function createFinanceService(options?: {
  accounts?: any[];
  journal?: any;
  postedLines?: any[];
}) {
  const accountRepo = {
    find: vi.fn().mockResolvedValue(options?.accounts ?? []),
    findBy: vi.fn().mockResolvedValue(options?.accounts ?? []),
    findOne: vi.fn().mockResolvedValue(null),
    create: vi.fn((v) => ({ id: 'acc-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const journalRepo = {
    findOne: vi.fn().mockResolvedValue(options?.journal ?? null),
    count: vi.fn().mockResolvedValue(1),
    create: vi.fn((v) => ({ id: 'je-new', ...v })),
    save: vi.fn(async (v) => v),
  };
  const lineQb = {
    innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    getMany: vi.fn().mockResolvedValue(options?.postedLines ?? []),
  };
  const lineRepo = {
    createQueryBuilder: vi.fn().mockReturnValue(lineQb),
    create: vi.fn((v) => v),
    save: vi.fn(async (v) => v),
  };
  const auditService = {
    logAction: vi.fn().mockResolvedValue(undefined),
  };
  const dataSource = {
    transaction: vi.fn(async (cb: any) =>
      cb({
        getRepository: (entity: any) => {
          if (entity === JournalEntryEntity) return journalRepo;
          if (entity === JournalLineEntity) return lineRepo;
          return accountRepo;
        },
      }),
    ),
  };

  return {
    service: new FinanceService(
      accountRepo as never,
      journalRepo as never,
      lineRepo as never,
      auditService as never,
      dataSource as never,
    ),
    journalRepo,
    lineRepo,
  };
}

describe('FinanceService (M36 Double-Entry Accounting)', () => {
  it('rejects unbalanced double-entry journal entries', async () => {
    const { service } = createFinanceService();

    await expect(
      service.createJournalEntry('comp-1', 'acc-1', {
        entry_date: '2026-12-14',
        description: 'Unbalanced test',
        lines: [
          { account_id: 'a1', debit_lkr: 10000, credit_lkr: 0 },
          { account_id: 'a2', debit_lkr: 0, credit_lkr: 9500 },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('blocks self-posting of journal entry (segregation of duties)', async () => {
    const { service } = createFinanceService({
      journal: {
        id: 'je-1',
        company_id: 'comp-1',
        status: 'PENDING_APPROVAL',
        submitted_by: 'acc-1',
      },
    });

    await expect(
      service.postJournalEntry('je-1', 'comp-1', 'acc-1'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('computes balanced Trial Balance, P&L, and Balance Sheet from posted journal lines', async () => {
    const accounts = [
      { id: 'cash', account_code: '1000', account_name: 'Cash', account_type: 'ASSET' },
      { id: 'equity', account_code: '3000', account_name: 'Equity', account_type: 'EQUITY' },
      { id: 'sales', account_code: '4000', account_name: 'Rice Sales', account_type: 'REVENUE' },
      { id: 'cogs', account_code: '5000', account_name: 'COGS', account_type: 'EXPENSE' },
    ];
    // Owner invests 100,000 Cash (Dr Cash 100k, Cr Equity 100k)
    // Cash sale of 60,000 (Dr Cash 60k, Cr Sales 60k)
    // Expense paid 35,000 (Dr COGS 35k, Cr Cash 35k)
    // Resulting: Cash = 125k (Asset); Equity = 100k + Net Profit 25k = 125k -> BALANCED!
    const postedLines = [
      { account_id: 'cash', debit_lkr: '100000.00', credit_lkr: '0.00' },
      { account_id: 'equity', debit_lkr: '0.00', credit_lkr: '100000.00' },
      { account_id: 'cash', debit_lkr: '60000.00', credit_lkr: '0.00' },
      { account_id: 'sales', debit_lkr: '0.00', credit_lkr: '60000.00' },
      { account_id: 'cogs', debit_lkr: '35000.00', credit_lkr: '0.00' },
      { account_id: 'cash', debit_lkr: '0.00', credit_lkr: '35000.00' },
    ];

    const { service } = createFinanceService({ accounts, postedLines });
    const statements = await service.getFinancialStatements('comp-1');

    expect(statements.trial_balance.is_balanced).toBe(true);
    expect(statements.trial_balance.grand_total_debit_lkr).toBe(195000);
    expect(statements.trial_balance.grand_total_credit_lkr).toBe(195000);
    expect(statements.profit_and_loss.total_revenue_lkr).toBe(60000);
    expect(statements.profit_and_loss.total_expense_lkr).toBe(35000);
    expect(statements.profit_and_loss.net_profit_lkr).toBe(25000);
    expect(statements.balance_sheet.total_assets_lkr).toBe(125000);
    expect(statements.balance_sheet.total_liabilities_and_equity_lkr).toBe(125000);
    expect(statements.balance_sheet.is_balanced).toBe(true);
  });
});
