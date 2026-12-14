import { describe, it, expect, vi } from 'vitest';
import {
  createRateLimitMiddleware,
  securityHeadersMiddleware,
} from './security.middleware.js';

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: any = null;
  return {
    headers,
    getStatus: () => statusCode,
    getBody: () => body,
    removeHeader: vi.fn((k: string) => {
      delete headers[k];
    }),
    setHeader: vi.fn((k: string, v: string) => {
      headers[k] = v;
    }),
    status: vi.fn((code: number) => {
      statusCode = code;
      return {
        json: (payload: any) => {
          body = payload;
        },
      };
    }),
  };
}

describe('Security Middleware (Phase 11 Hardening)', () => {
  it('sets mandatory security headers and strips X-Powered-By', () => {
    const res = createMockRes();
    const next = vi.fn();
    securityHeadersMiddleware({} as any, res as any, next);

    expect(res.removeHeader).toHaveBeenCalledWith('X-Powered-By');
    expect(res.headers['X-Content-Type-Options']).toBe('nosniff');
    expect(res.headers['X-Frame-Options']).toBe('DENY');
    expect(res.headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(next).toHaveBeenCalledOnce();
  });

  it('rate-limits brute-force attempts on /auth/login with HTTP 429', () => {
    const limiter = createRateLimitMiddleware({ windowMs: 60_000, authMax: 3, apiMax: 10 });
    const req = { path: '/auth/login', ip: '192.168.1.50', headers: {} } as any;

    for (let i = 0; i < 3; i++) {
      const res = createMockRes();
      const next = vi.fn();
      limiter(req, res as any, next);
      expect(next).toHaveBeenCalledOnce();
    }

    const blockedRes = createMockRes();
    const blockedNext = vi.fn();
    limiter(req, blockedRes as any, blockedNext);

    expect(blockedNext).not.toHaveBeenCalled();
    expect(blockedRes.getStatus()).toBe(429);
    expect(blockedRes.getBody()?.error).toBe('Too Many Requests');
    expect(blockedRes.headers['Retry-After']).toBeDefined();
  });
});
