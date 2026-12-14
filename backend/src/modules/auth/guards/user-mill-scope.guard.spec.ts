import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UserMillScopeGuard } from './user-mill-scope.guard.js';

const millId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const otherMillId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const user = {
  userId: '11111111-1111-4111-8111-111111111111',
  companyId: '22222222-2222-4222-8222-222222222222',
};

function createGuard(request: Record<string, unknown>, queryResults: unknown[][]) {
  const dataSource = {
    query: vi.fn().mockImplementation(() => Promise.resolve(queryResults.shift() ?? [])),
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  };
  return {
    guard: new UserMillScopeGuard(dataSource as never),
    context,
    dataSource,
  };
}

describe('UserMillScopeGuard', () => {
  it('scopes an unfiltered list to the sole assigned mill', async () => {
    const request = {
      method: 'GET',
      path: '/api/v1/inventory-production/paddy-lots',
      user,
      query: {},
      params: {},
      body: {},
    };
    const { guard, context } = createGuard(request, [[{ id: millId }]]);
    await expect(guard.canActivate(context as never)).resolves.toBe(true);
    expect(request.query.mill_id).toBe(millId);
  });

  it('requires an explicit mill selection when multiple mills are assigned', async () => {
    const request = {
      method: 'GET',
      path: '/api/v1/inventory-production/paddy-lots',
      user,
      query: {},
      params: {},
      body: {},
    };
    const { guard, context } = createGuard(request, [[{ id: millId }, { id: otherMillId }]]);
    await expect(guard.canActivate(context as never)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('denies access to a resource at an unassigned mill', async () => {
    const request = {
      method: 'GET',
      path: '/api/v1/inventory-production/paddy-lots/lot-id',
      user,
      query: {},
      params: {},
      body: {},
    };
    const { guard, context } = createGuard(request, [
      [{ id: millId }],
      [{ mill_id: otherMillId }],
    ]);
    await expect(guard.canActivate(context as never)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
