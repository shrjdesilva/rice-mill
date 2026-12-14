import type { NextFunction, Request, Response } from 'express';

/**
 * Sets baseline enterprise HTTP security headers without external dependencies.
 */
export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-XSS-Protection', '0');

  if (process.env.NODE_ENV === 'production') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains',
    );
  }

  next();
}

interface RateBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  windowMs?: number;
  authMax?: number;
  apiMax?: number;
}

/**
 * Sliding-window IP rate limiter protecting auth endpoints from brute force
 * and general API routes from abusive floods.
 */
export function createRateLimitMiddleware(options: RateLimitOptions = {}) {
  const windowMs = options.windowMs ?? 60_000;
  const authMax = options.authMax ?? 20;
  const apiMax = options.apiMax ?? 300;
  const buckets = new Map<string, RateBucket>();

  return function rateLimitMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    const now = Date.now();
    const path = req.path || req.originalUrl || '';
    const isAuthEndpoint =
      path.startsWith('/auth/login') || path.startsWith('/auth/register');
    const limit = isAuthEndpoint ? authMax : apiMax;
    const ip =
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';
    const key = `${isAuthEndpoint ? 'auth' : 'api'}:${ip}`;

    let bucket = buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, limit - bucket.count)));

    if (bucket.count > limit) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        statusCode: 429,
        error: 'Too Many Requests',
        message: isAuthEndpoint
          ? 'Too many authentication attempts. Please try again shortly.'
          : 'API rate limit exceeded. Please slow down.',
      });
      return;
    }

    // Periodic cleanup to prevent unbounded memory growth
    if (buckets.size > 10_000) {
      for (const [k, b] of buckets.entries()) {
        if (now >= b.resetAt) buckets.delete(k);
      }
    }

    next();
  };
}
