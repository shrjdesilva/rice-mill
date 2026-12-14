import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { CompanyManagementService } from './company-management.service.js';

function createMockRepo() {
  return {
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
    count: vi.fn(async () => 0),
    create: vi.fn((d: any) => ({ ...d })),
    save: vi.fn(async (d: any) => ({ id: d.id || 'mock-id', ...d })),
  };
}

describe('CompanyManagementService (M01 – Enterprise Company Management)', () => {
  let service: CompanyManagementService;
  let auditService: { logAction: ReturnType<typeof vi.fn> };
  let companyRepo: ReturnType<typeof createMockRepo>;
  let millRepo: ReturnType<typeof createMockRepo>;
  let legalRepo: ReturnType<typeof createMockRepo>;
  let addressRepo: ReturnType<typeof createMockRepo>;
  let contactRepo: ReturnType<typeof createMockRepo>;
  let directorRepo: ReturnType<typeof createMockRepo>;
  let shareholderRepo: ReturnType<typeof createMockRepo>;
  let ownershipHistoryRepo: ReturnType<typeof createMockRepo>;
  let docRepo: ReturnType<typeof createMockRepo>;
  let docVersionRepo: ReturnType<typeof createMockRepo>;
  let brandingRepo: ReturnType<typeof createMockRepo>;
  let activityRepo: ReturnType<typeof createMockRepo>;
  let financialRepo: ReturnType<typeof createMockRepo>;
  let statusHistoryRepo: ReturnType<typeof createMockRepo>;
  let approvalReqRepo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    auditService = { logAction: vi.fn(async () => ({})) };
    companyRepo = createMockRepo();
    millRepo = createMockRepo();
    legalRepo = createMockRepo();
    addressRepo = createMockRepo();
    contactRepo = createMockRepo();
    directorRepo = createMockRepo();
    shareholderRepo = createMockRepo();
    ownershipHistoryRepo = createMockRepo();
    docRepo = createMockRepo();
    docVersionRepo = createMockRepo();
    brandingRepo = createMockRepo();
    activityRepo = createMockRepo();
    financialRepo = createMockRepo();
    statusHistoryRepo = createMockRepo();
    approvalReqRepo = createMockRepo();

    service = new CompanyManagementService(
      auditService as any,
      companyRepo as any,
      millRepo as any,
      legalRepo as any,
      addressRepo as any,
      contactRepo as any,
      directorRepo as any,
      shareholderRepo as any,
      ownershipHistoryRepo as any,
      docRepo as any,
      docVersionRepo as any,
      brandingRepo as any,
      activityRepo as any,
      financialRepo as any,
      statusHistoryRepo as any,
      approvalReqRepo as any,
    );
  });

  it('registers a legal company with unique CMP code in DRAFT and blocks duplicate registration numbers per country', async () => {
    companyRepo.count.mockResolvedValue(1);
    const created = await service.registerCompany(
      {
        legal_name: 'Ceylon Heritage Rice Mills (Pvt) Ltd',
        company_type: 'PVT_LTD',
        registration_number: 'PV00294811',
        country: 'Sri Lanka',
      },
      'user-1',
    );
    expect(created.company_code).toBe('CMP-00002');
    expect(created.status).toBe('DRAFT');

    companyRepo.findOne.mockResolvedValueOnce(created);
    await expect(
      service.registerCompany(
        {
          legal_name: 'Another Name Ltd',
          company_type: 'PVT_LTD',
          registration_number: 'PV00294811',
          country: 'Sri Lanka',
        },
        'user-1',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('validates active shareholder ownership percentage <= 100.000% and records ownership history', async () => {
    shareholderRepo.find.mockResolvedValue([{ ownership_percentage: '75.000', status: 'ACTIVE' }]);

    await expect(
      service.addShareholder(
        'comp-1',
        {
          shareholder_name: 'Overflow Holder',
          shareholder_type: 'INDIVIDUAL',
          nic_or_reg_no: '851234567V',
          shares_held: 300,
          ownership_percentage: 30,
          effective_from: '2026-01-01',
        },
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);

    const valid = await service.addShareholder(
      'comp-1',
      {
        shareholder_name: 'Minority Holder',
        shareholder_type: 'INDIVIDUAL',
        nic_or_reg_no: '851234567V',
        shares_held: 250,
        ownership_percentage: 25,
        effective_from: '2026-01-01',
      },
      'user-1',
    );
    expect(valid.ownership_percentage).toBe('25.000');
    expect(ownershipHistoryRepo.save).toHaveBeenCalledOnce();
  });

  it('rejects disallowed document MIME types / oversized uploads and enforces SoD on verification', async () => {
    await expect(
      service.uploadDocument(
        'comp-1',
        {
          category: 'INCORPORATION',
          title: 'Malicious Script',
          file_name: 'run.exe',
          mime_type: 'application/x-msdownload',
          file_size_bytes: 1024,
          storage_ref: '/vault/run.exe',
        },
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);

    const { document } = await service.uploadDocument(
      'comp-1',
      {
        category: 'INCORPORATION',
        title: 'Certificate of Incorporation',
        file_name: 'cert.pdf',
        mime_type: 'application/pdf',
        file_size_bytes: 204800,
        storage_ref: '/vault/cert_v1.pdf',
      },
      'user-1',
    );
    expect(document.current_version).toBe(1);

    docRepo.findOne.mockResolvedValue(document);
    await expect(service.verifyDocument('comp-1', document.id, 'user-1')).rejects.toThrow(
      ForbiddenException,
    );

    const verified = await service.verifyDocument('comp-1', document.id, 'user-2');
    expect(verified.verification_status).toBe('VERIFIED');
  });

  it('enforces SoD on company approval and prevents modifying a CLOSED company', async () => {
    companyRepo.findOne.mockResolvedValue({
      id: 'comp-1',
      status: 'PENDING_APPROVAL',
      submitted_by: 'user-1',
    });

    await expect(
      service.approveCompany('comp-1', 'Self approve attempt', 'user-1'),
    ).rejects.toThrow(ForbiddenException);

    const active = await service.approveCompany('comp-1', 'Board verified', 'user-2');
    expect(active.status).toBe('ACTIVE');

    companyRepo.findOne.mockResolvedValue({ id: 'comp-1', status: 'CLOSED' });
    await expect(
      service.changeLifecycleStatus('comp-1', 'ACTIVE', 'Try reopen', 'user-2'),
    ).rejects.toThrow(BadRequestException);
  });
});
