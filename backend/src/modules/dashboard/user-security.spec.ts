import { describe, it, expect, vi } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService M05 – User Auth Security & Access Reviews', () => {
  it('blocks administrator self-deactivation and self-certification on access reviews (SoD)', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('COUNT(*)')) return [{ cnt: 0 }];
      return [];
    });
    const service = new DashboardService({ query } as any);

    await expect(service.updateUserStatus('admin-1', false, 'admin-1')).rejects.toThrow(
      BadRequestException,
    );

    await expect(
      service.createAccessReview(
        'comp-1',
        { target_user_id: 'admin-1', review_period: '2026-Q4', decision: 'CERTIFIED' },
        'admin-1',
      ),
    ).rejects.toThrow(ForbiddenException);

    const rev = await service.createAccessReview(
      'comp-1',
      { target_user_id: 'user-2', review_period: '2026-Q4', decision: 'CERTIFIED' },
      'admin-1',
    );
    expect(rev.review_code).toBe('REV-00001');
    expect(rev.decision).toBe('CERTIFIED');
  });
});
