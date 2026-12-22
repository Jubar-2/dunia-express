import type { CookieOptions } from 'express';

const DURATION_UNITS_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export function parseDurationMs(
  raw: string | undefined,
  fallbackMs: number,
): number {
  if (!raw) return fallbackMs;
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : fallbackMs;
  }
  const match = /^(\d+)([smhd])$/i.exec(trimmed);
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unitMs = DURATION_UNITS_MS[match[2].toLowerCase()];
  if (!Number.isFinite(amount) || amount <= 0 || !unitMs) return fallbackMs;
  return amount * unitMs;
}

export const DEFAULT_ACCESS_EXPIRES_MS = 15 * 60 * 1000;
export const DEFAULT_REFRESH_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

export function getAccessCookieOptions(
  isProduction: boolean,
  maxAgeMs = DEFAULT_ACCESS_EXPIRES_MS,
): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api',
    maxAge: maxAgeMs,
  };
}

export function getRefreshCookieOptions(
  isProduction: boolean,
  maxAgeMs = DEFAULT_REFRESH_EXPIRES_MS,
): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: maxAgeMs,
  };
}

export function getCsrfCookieOptions(
  isProduction: boolean,
  maxAgeMs = DEFAULT_REFRESH_EXPIRES_MS,
): CookieOptions {
  return {
    httpOnly: false,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function parseAllowedOrigins(rawOrigin?: string): string[] {
  if (!rawOrigin) return [];
  return rawOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export const DEV_DEFAULT_ORIGINS = [
  'http://localhost:3001',
  'http://localhost:3000',
];
