import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CsrfGuard } from './csrf.guard.js';

function createHttpContext(req: Record<string, any>): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  } as unknown as ExecutionContext;
}

describe('CsrfGuard', () => {
  let guard: CsrfGuard;
  let envMap: Record<string, string | undefined>;

  beforeEach(() => {
    envMap = {
      NODE_ENV: 'development',
      FRONTEND_ORIGIN: 'http://localhost:3001',
    };
    const configService = {
      get: vi.fn((key: string) => envMap[key]),
    } as unknown as ConfigService;
    guard = new CsrfGuard(configService);
  });

  it('allows safe GET requests without CSRF token', () => {
    const ctx = createHttpContext({
      method: 'GET',
      originalUrl: '/api/auth/me',
      cookies: { accessToken: 'jwt' },
      headers: {},
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('exempts /api/auth/login and /api/auth/register', () => {
    const ctx = createHttpContext({
      method: 'POST',
      originalUrl: '/api/auth/login',
      cookies: {},
      headers: {},
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows Bearer-only non-browser requests when no auth cookies are present', () => {
    const ctx = createHttpContext({
      method: 'POST',
      originalUrl: '/api/products',
      cookies: {},
      headers: { authorization: 'Bearer test.jwt.token' },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('rejects cookie-authenticated mutation with missing CSRF token', () => {
    const ctx = createHttpContext({
      method: 'POST',
      originalUrl: '/api/products',
      cookies: { accessToken: 'jwt', csrfToken: 'secret-csrf-token' },
      headers: { origin: 'http://localhost:3001' },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('rejects cookie-authenticated mutation from unauthorized cross-origin', () => {
    const ctx = createHttpContext({
      method: 'POST',
      originalUrl: '/api/products',
      cookies: { accessToken: 'jwt', csrfToken: 'secret-csrf-token' },
      headers: {
        origin: 'https://evil.example.com',
        'x-csrf-token': 'secret-csrf-token',
      },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('rejects production cookie-authenticated mutation when Origin and Referer are missing', () => {
    envMap.NODE_ENV = 'production';
    envMap.FRONTEND_ORIGIN = 'https://admin.dunia.com';

    const ctx = createHttpContext({
      method: 'POST',
      originalUrl: '/api/auth/refresh',
      cookies: { refreshToken: 'rt', csrfToken: 'secret-csrf-token' },
      headers: { 'x-csrf-token': 'secret-csrf-token' },
    });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('allows cookie-authenticated mutation when Origin and double-submit CSRF token match', () => {
    const ctx = createHttpContext({
      method: 'POST',
      originalUrl: '/api/auth/refresh',
      cookies: { refreshToken: 'rt', csrfToken: 'secret-csrf-token' },
      headers: {
        origin: 'http://localhost:3001',
        'x-csrf-token': 'secret-csrf-token',
      },
    });
    expect(guard.canActivate(ctx)).toBe(true);
  });
});
