import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

function createAuthService(mockUser: any = null) {
  const usersRepository = {
    findOne: vi.fn().mockResolvedValue(mockUser),
    save: vi.fn(async (entity) => entity),
  };
  const employeesRepository = {};
  const jwtService = {
    sign: vi.fn((payload: any, opts: any) =>
      opts?.expiresIn === '7d' ? 'signed-refresh-token' : 'signed-access-token',
    ),
    verify: vi.fn().mockReturnValue({ sub: 'user-1', company_id: 'comp-1' }),
  };

  return {
    service: new AuthService(
      usersRepository as never,
      employeesRepository as never,
      jwtService as never,
    ),
    usersRepository,
    jwtService,
  };
}

describe('AuthService', () => {
  it('throws UnauthorizedException on invalid credentials', async () => {
    const { service } = createAuthService(null);

    await expect(
      service.login({ email: 'nobody@mill.lk', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('stores hashed refresh token on login and rejects refresh after logout', async () => {
    const passwordHash = await bcrypt.hash('secret123', 4);
    const user: any = {
      id: 'user-1',
      email: 'admin@mill.lk',
      company_id: 'comp-1',
      password_hash: passwordHash,
      is_active: true,
      roles: [],
      refresh_token_hash: null,
      refresh_token_expires_at: null,
    };
    const { service } = createAuthService(user);

    const loginRes = await service.login({
      email: 'admin@mill.lk',
      password: 'secret123',
    });
    expect(loginRes.access_token).toBe('signed-access-token');
    expect(loginRes.refresh_token).toBe('signed-refresh-token');
    expect(user.refresh_token_hash).toBeTruthy();

    const refreshed = await service.refreshToken('signed-refresh-token');
    expect(refreshed.access_token).toBe('signed-access-token');

    await service.logout('user-1');
    expect(user.refresh_token_hash).toBeNull();

    await expect(
      service.refreshToken('signed-refresh-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
