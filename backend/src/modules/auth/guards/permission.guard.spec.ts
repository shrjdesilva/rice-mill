import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PermissionGuard } from './permission.guard.js';

const user = {
  userId: '11111111-1111-1111-1111-111111111111',
  companyId: '22222222-2222-2222-2222-222222222222',
};

function createGuard(grants: unknown[]) {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue({ module: 'operations_dashboard', action: 'view' }),
  };
  const dataSource = { query: vi.fn().mockResolvedValue(grants) };
  const request = { user };
  const context = {
    getHandler: vi.fn(),
    getClass: vi.fn(),
    switchToHttp: () => ({ getRequest: () => request }),
  };
  return { guard: new PermissionGuard(reflector as never, dataSource as never), context, dataSource };
}

describe('PermissionGuard', () => {
  it('allows a user only when the required active permission is granted', async () => {
    const { guard, context } = createGuard([{ allowed: 1 }]);
    await expect(guard.canActivate(context as never)).resolves.toBe(true);
  });

  it('denies access when no active matching permission exists', async () => {
    const { guard, context } = createGuard([]);
    await expect(guard.canActivate(context as never)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
