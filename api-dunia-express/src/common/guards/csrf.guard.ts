import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';
import type { Request } from 'express';
import {
  DEV_DEFAULT_ORIGINS,
  parseAllowedOrigins,
} from '../../auth/auth-cookie.util.js';
import {
  CUSTOMER_ACCESS_COOKIE,
  CUSTOMER_REFRESH_COOKIE,
} from '../../customer-auth/strategies/customer-jwt.strategy.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_EXEMPT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/customer-auth/login',
  '/api/customer-auth/register',
  '/api/customer-auth/forgot-password',
  '/api/customer-auth/reset-password',
]);

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return true;
    }

    const req = context.switchToHttp().getRequest<Request>();
    const method = req.method?.toUpperCase() ?? 'GET';
    if (SAFE_METHODS.has(method)) {
      return true;
    }

    const path = (req.originalUrl || req.url || '').split('?')[0];
    if (CSRF_EXEMPT_PATHS.has(path)) {
      return true;
    }

    const hasAuthCookie = Boolean(
      req.cookies?.accessToken ||
        req.cookies?.refreshToken ||
        req.cookies?.[CUSTOMER_ACCESS_COOKIE] ||
        req.cookies?.[CUSTOMER_REFRESH_COOKIE],
    );
    const hasBearerHeader =
      typeof req.headers.authorization === 'string' &&
      req.headers.authorization.startsWith('Bearer ');

    // Allow pure non-browser Bearer API clients when no auth cookies are present.
    if (!hasAuthCookie && hasBearerHeader) {
      return true;
    }

    // Only enforce CSRF when cookies are present (or on cookie-only auth endpoints).
    const isCookieAuthEndpoint =
      path === '/api/auth/refresh' ||
      path === '/api/auth/logout' ||
      path === '/api/auth/logout-all' ||
      path === '/api/customer-auth/refresh' ||
      path === '/api/customer-auth/logout';
    if (!hasAuthCookie && !isCookieAuthEndpoint) {
      return true;
    }

    this.validateOrigin(req);
    this.validateDoubleSubmitToken(req);

    return true;
  }

  private validateOrigin(req: Request): void {
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';
    const configuredOrigins = parseAllowedOrigins(
      this.configService.get<string>('FRONTEND_ORIGIN'),
    );
    const allowedOrigins =
      configuredOrigins.length > 0
        ? configuredOrigins
        : isProduction
          ? []
          : DEV_DEFAULT_ORIGINS;

    const rawOrigin = req.headers.origin;
    const rawReferer = req.headers.referer;
    let requestOrigin: string | null = null;

    if (typeof rawOrigin === 'string' && rawOrigin.trim()) {
      requestOrigin = rawOrigin.trim().replace(/\/+$/, '');
    } else if (typeof rawReferer === 'string' && rawReferer.trim()) {
      try {
        requestOrigin = new URL(rawReferer).origin;
      } catch {
        throw new ForbiddenException('Invalid Referer header');
      }
    }

    if (isProduction && !requestOrigin) {
      throw new ForbiddenException('Origin header is required');
    }

    if (requestOrigin && !allowedOrigins.includes(requestOrigin)) {
      throw new ForbiddenException('Cross-origin request rejected by CSRF policy');
    }
  }

  private validateDoubleSubmitToken(req: Request): void {
    const cookieToken = req.cookies?.csrfToken;
    const headerValue = req.headers['x-csrf-token'];
    const headerToken = Array.isArray(headerValue) ? headerValue[0] : headerValue;

    if (
      typeof cookieToken !== 'string' ||
      typeof headerToken !== 'string' ||
      !cookieToken ||
      !headerToken
    ) {
      throw new ForbiddenException('Missing CSRF token');
    }

    const cookieBuf = Buffer.from(cookieToken);
    const headerBuf = Buffer.from(headerToken);

    if (
      cookieBuf.length !== headerBuf.length ||
      !crypto.timingSafeEqual(cookieBuf, headerBuf)
    ) {
      throw new ForbiddenException('Invalid CSRF token');
    }
  }
}
