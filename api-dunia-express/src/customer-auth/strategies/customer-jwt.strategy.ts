import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { CustomerAuthRepository } from '../customer-auth.repository.js';

export interface CustomerJwtAccessPayload {
  sub: string;
  email: string;
  jti: string;
  token_type: 'access';
  actor_type: 'customer';
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}

export interface CustomerJwtRefreshPayload {
  sub: string;
  jti: string;
  token_type: 'refresh';
  actor_type: 'customer';
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}

export interface AuthenticatedCustomerPayload {
  id: string;
  email: string;
}

export const CUSTOMER_ACCESS_COOKIE = 'customerAccessToken';
export const CUSTOMER_REFRESH_COOKIE = 'customerRefreshToken';

@Injectable()
export class CustomerJwtStrategy extends PassportStrategy(
  Strategy,
  'customer-jwt',
) {
  constructor(
    configService: ConfigService,
    private readonly customerAuthRepository: CustomerAuthRepository,
  ) {
    const accessSecret = configService.get<string>('JWT_ACCESS_SECRET');
    if (!accessSecret) {
      throw new Error('JWT_ACCESS_SECRET is required but not configured');
    }

    const issuer = configService.get<string>('JWT_ISSUER');
    const audience = configService.get<string>('JWT_AUDIENCE');

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.[CUSTOMER_ACCESS_COOKIE] ?? null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: accessSecret,
      ...(issuer ? { issuer } : {}),
      ...(audience ? { audience } : {}),
    });
  }

  async validate(
    payload: CustomerJwtAccessPayload,
  ): Promise<AuthenticatedCustomerPayload> {
    if (
      payload.token_type !== 'access' ||
      payload.actor_type !== 'customer'
    ) {
      throw new UnauthorizedException('Invalid token type');
    }

    if (!payload.sub || typeof payload.sub !== 'string') {
      throw new UnauthorizedException('Invalid token claims');
    }

    const found = await this.customerAuthRepository.findCustomerById(
      payload.sub,
    );
    if (!found) {
      throw new UnauthorizedException('Customer account not found');
    }

    return {
      id: found.id,
      email: found.email,
    };
  }
}
