import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionsService } from './sessions.service.js';
import { PasswordService } from '../common/security/password/password.service.js';
import { validateEnv } from '../common/config/env.validation.js';
import type { Request, Response } from 'express';

describe('Auth Cookie-Based Flow Integration (In-Memory Sessions)', () => {
  let controller: AuthController;
  let authService: AuthService;
  let sessionsService: SessionsService;
  let jwtService: JwtService;
  let storedSessions: Map<string, any>;
  let mockUser: any;

  beforeEach(async () => {
    storedSessions = new Map();
    const passwordService = new PasswordService();
    const hashedPassword = await passwordService.hashPassword('StrongPass123!');

    mockUser = {
      id: 'user-uuid-1',
      email: 'admin@dunia.test',
      fullName: 'Admin User',
      password: hashedPassword,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const configMap: Record<string, string> = {
      NODE_ENV: 'test',
      JWT_ACCESS_SECRET: 'test_access_secret_min_32_characters_long',
      JWT_REFRESH_SECRET: 'test_refresh_secret_min_32_characters_long',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      JWT_ISSUER: 'dunia-express',
      JWT_AUDIENCE: 'dunia-admin',
      FRONTEND_ORIGIN: 'http://localhost:3001',
    };

    const configService = {
      get: vi.fn((key: string) => configMap[key]),
      getOrThrow: vi.fn((key: string) => {
        if (!configMap[key]) throw new Error(`Missing ${key}`);
        return configMap[key];
      }),
    } as unknown as ConfigService;

    const usersRepository = {
      findByEmail: vi.fn(async (email: string) =>
        email === mockUser.email ? mockUser : null,
      ),
      findById: vi.fn(async (id: string) =>
        id === mockUser.id ? mockUser : null,
      ),
    } as any;

    const sessionsRepository = {
      createSession: vi.fn(async (data: any) => {
        const id = data.id;
        const record = {
          id,
          userId: data.userId,
          tokenHash: data.tokenHash,
          tokenFamilyId: data.tokenFamilyId,
          expiresAt: data.expiresAt,
          revokedAt: null,
          createdAt: new Date(),
          lastUsedAt: null,
        };
        storedSessions.set(id, record);
        return record;
      }),
      findById: vi.fn(async (id: string) => storedSessions.get(id) ?? null),
      rotateSession: vi.fn(async (oldId: string, newData: any) => {
        const existing = storedSessions.get(oldId);
        if (!existing) return { success: false, reason: 'not_found' };
        if (existing.revokedAt) {
          for (const s of storedSessions.values()) {
            if (s.tokenFamilyId === existing.tokenFamilyId && !s.revokedAt) {
              s.revokedAt = new Date();
            }
          }
          return {
            success: false,
            reason: 'already_revoked',
            familyId: existing.tokenFamilyId,
          };
        }
        existing.revokedAt = new Date();
        existing.lastUsedAt = new Date();
        const newSession = {
          id: newData.id,
          userId: newData.userId,
          tokenHash: newData.tokenHash,
          tokenFamilyId: newData.tokenFamilyId,
          expiresAt: newData.expiresAt,
          revokedAt: null,
          createdAt: new Date(),
          lastUsedAt: null,
        };
        storedSessions.set(newSession.id, newSession);
        return { success: true, session: newSession };
      }),
      revokeSession: vi.fn(async (id: string) => {
        const s = storedSessions.get(id);
        if (!s || s.revokedAt) return false;
        s.revokedAt = new Date();
        return true;
      }),
      revokeAllUserSessions: vi.fn(async (userId: string) => {
        let count = 0;
        for (const s of storedSessions.values()) {
          if (s.userId === userId && !s.revokedAt) {
            s.revokedAt = new Date();
            count++;
          }
        }
        return count;
      }),
      revokeTokenFamily: vi.fn(async (familyId: string) => {
        let count = 0;
        for (const s of storedSessions.values()) {
          if (s.tokenFamilyId === familyId && !s.revokedAt) {
            s.revokedAt = new Date();
            count++;
          }
        }
        return count;
      }),
    } as any;

    sessionsService = new SessionsService(sessionsRepository);
    jwtService = new JwtService({});
    const auditService = { log: vi.fn().mockResolvedValue(undefined) } as any;

    authService = new AuthService(
      usersRepository,
      passwordService,
      configService,
      jwtService,
      auditService,
      sessionsService,
    );
    controller = new AuthController(authService, configService);
  });

  function createCookieRes() {
    const cookies: Record<string, { value: string; options: any }> = {};
    const cleared: Record<string, any> = {};
    const headers: Record<string, string> = {};
    const res = {
      cookie: vi.fn((name: string, value: string, options: any) => {
        cookies[name] = { value, options };
      }),
      clearCookie: vi.fn((name: string, options: any) => {
        cleared[name] = options;
      }),
      setHeader: vi.fn((name: string, value: string) => {
        headers[name] = value;
      }),
    } as unknown as Response;
    return { res, cookies, cleared, headers };
  }

  it('matches JWT sessionId with DB refresh_sessions.id across login, refresh, reuse detection, logout, and logoutAll', async () => {
    // 1. Login
    const loginRes = createCookieRes();
    const loginBody = await controller.login(
      { email: 'admin@dunia.test', password: 'StrongPass123!' },
      '127.0.0.1',
      { headers: { 'user-agent': 'vitest' } } as unknown as Request,
      loginRes.res,
    );

    expect((loginBody as any).access_token).toBeUndefined();
    expect((loginBody as any).refresh_token).toBeUndefined();
    expect(loginRes.cookies.accessToken.options.path).toBe('/api');
    expect(loginRes.cookies.refreshToken.options.path).toBe('/api/auth');

    const initialRt = loginRes.cookies.refreshToken.value;
    const initialDecoded: any = jwtService.decode(initialRt);
    expect(storedSessions.has(initialDecoded.sessionId)).toBe(true);

    // 2. Refresh rotates session & updates both cookies
    const refreshRes = createCookieRes();
    await controller.refresh(
      {
        cookies: {
          refreshToken: initialRt,
          csrfToken: loginRes.cookies.csrfToken.value,
        },
        headers: { 'user-agent': 'vitest' },
      } as unknown as Request,
      refreshRes.res,
      '127.0.0.1',
    );

    const rotatedRt = refreshRes.cookies.refreshToken.value;
    const rotatedDecoded: any = jwtService.decode(rotatedRt);
    expect(rotatedDecoded.sessionId).not.toBe(initialDecoded.sessionId);
    expect(storedSessions.get(initialDecoded.sessionId).revokedAt).toBeTruthy();
    expect(storedSessions.get(rotatedDecoded.sessionId).revokedAt).toBeNull();

    // 3. Reused refresh token revokes the entire session family
    await expect(
      controller.refresh(
        {
          cookies: { refreshToken: initialRt },
          headers: { 'user-agent': 'vitest' },
        } as unknown as Request,
        createCookieRes().res,
        '127.0.0.1',
      ),
    ).rejects.toThrow(UnauthorizedException);
    expect(storedSessions.get(rotatedDecoded.sessionId).revokedAt).toBeTruthy();

    // 4. Fresh login -> logout revokes exact session & clears both cookies
    const login2 = createCookieRes();
    await controller.login(
      { email: 'admin@dunia.test', password: 'StrongPass123!' },
      '127.0.0.1',
      { headers: { 'user-agent': 'vitest' } } as unknown as Request,
      login2.res,
    );
    const rt2 = login2.cookies.refreshToken.value;
    const decoded2: any = jwtService.decode(rt2);

    const logoutRes = createCookieRes();
    await controller.logout(
      {
        cookies: { refreshToken: rt2 },
        headers: { 'user-agent': 'vitest' },
      } as unknown as Request,
      logoutRes.res,
      '127.0.0.1',
    );
    expect(storedSessions.get(decoded2.sessionId).revokedAt).toBeTruthy();
    expect(logoutRes.cleared.accessToken.path).toBe('/api');
    expect(logoutRes.cleared.refreshToken.path).toBe('/api/auth');

    // 5. LogoutAll revokes all remaining active sessions
    const login3 = createCookieRes();
    await controller.login(
      { email: 'admin@dunia.test', password: 'StrongPass123!' },
      '127.0.0.1',
      { headers: { 'user-agent': 'vitest' } } as unknown as Request,
      login3.res,
    );
    const logoutAllRes = createCookieRes();
    await controller.logoutAll(
      mockUser.id,
      logoutAllRes.res,
      '127.0.0.1',
      { headers: { 'user-agent': 'vitest' } } as unknown as Request,
    );
    for (const s of storedSessions.values()) {
      expect(s.revokedAt).toBeTruthy();
    }
  });

  it('rejects production env config when FRONTEND_ORIGIN is missing', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://localhost:5432/db',
        JWT_ACCESS_SECRET: 'access_secret_at_least_16_chars',
        JWT_REFRESH_SECRET: 'refresh_secret_at_least_16_chars',
      }),
    ).toThrow(/FRONTEND_ORIGIN is required in production/);
  });
});
