import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import crypto from 'node:crypto';
import { PasswordService } from '../common/security/password/password.service.js';
import { CustomerAuthRepository } from './customer-auth.repository.js';
import { CustomerChangePasswordDto } from './dto/customer-change-password.dto.js';
import { CustomerForgotPasswordDto } from './dto/customer-forgot-password.dto.js';
import { CustomerLoginDto } from './dto/customer-login.dto.js';
import { CustomerRegisterDto } from './dto/customer-register.dto.js';
import { CustomerResetPasswordDto } from './dto/customer-reset-password.dto.js';
import {
  sanitizeCustomer,
  type CustomerResponseDto,
} from './dto/customer-response.dto.js';
import { CustomerUpdateProfileDto } from './dto/customer-update-profile.dto.js';
import type {
  CustomerJwtAccessPayload,
  CustomerJwtRefreshPayload,
} from './strategies/customer-jwt.strategy.js';

export interface CustomerTokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class CustomerAuthService {
  constructor(
    private readonly customerAuthRepository: CustomerAuthRepository,
    private readonly passwordService: PasswordService,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  private async generateTokenPair(
    customerId: string,
    email: string,
  ): Promise<CustomerTokenPair> {
    const accessSecret =
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const refreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const accessExpiresIn =
      this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '15m';
    const refreshExpiresIn =
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';
    const issuer = this.configService.get<string>('JWT_ISSUER');
    const audience = this.configService.get<string>('JWT_AUDIENCE');

    const signOptions = {
      ...(issuer ? { issuer } : {}),
      ...(audience ? { audience } : {}),
    };

    const accessPayload: CustomerJwtAccessPayload = {
      sub: customerId,
      email,
      jti: crypto.randomUUID(),
      token_type: 'access',
      actor_type: 'customer',
    };

    const refreshPayload: CustomerJwtRefreshPayload = {
      sub: customerId,
      jti: crypto.randomUUID(),
      token_type: 'refresh',
      actor_type: 'customer',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
        ...signOptions,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
        ...signOptions,
      }),
    ]);

    return { accessToken, refreshToken };
  }

  async register(
    dto: CustomerRegisterDto,
  ): Promise<{ customer: CustomerResponseDto } & CustomerTokenPair> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existingByEmail =
      await this.customerAuthRepository.findCustomerByEmail(normalizedEmail);
    if (existingByEmail) {
      throw new ConflictException('Customer with this email already exists');
    }

    if (dto.phoneNumber) {
      const existingByPhone =
        await this.customerAuthRepository.findCustomerByPhone(dto.phoneNumber);
      if (existingByPhone) {
        throw new ConflictException(
          'Customer with this phone number already exists',
        );
      }
    }

    const hashedPassword = await this.passwordService.hashPassword(
      dto.password,
    );

    const created = await this.customerAuthRepository.createCustomer({
      fullName: dto.fullName,
      email: normalizedEmail,
      phoneNumber: dto.phoneNumber ?? null,
      password: hashedPassword,
    });

    const tokens = await this.generateTokenPair(created.id, created.email);

    return {
      customer: sanitizeCustomer(created),
      ...tokens,
    };
  }

  async login(
    dto: CustomerLoginDto,
  ): Promise<{ customer: CustomerResponseDto } & CustomerTokenPair> {
    if (!dto.email && !dto.phoneNumber) {
      throw new BadRequestException('Email or phone number is required');
    }

    const found = dto.email
      ? await this.customerAuthRepository.findCustomerByEmail(
          dto.email.trim().toLowerCase(),
        )
      : await this.customerAuthRepository.findCustomerByPhone(
          dto.phoneNumber!.trim(),
        );

    if (!found) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await this.passwordService.comparePassword(
      dto.password,
      found.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokenPair(found.id, found.email);

    return {
      customer: sanitizeCustomer(found),
      ...tokens,
    };
  }

  async refresh(rawRefreshToken: string): Promise<CustomerTokenPair> {
    const refreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const issuer = this.configService.get<string>('JWT_ISSUER');
    const audience = this.configService.get<string>('JWT_AUDIENCE');

    let payload: CustomerJwtRefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<CustomerJwtRefreshPayload>(
        rawRefreshToken,
        {
          secret: refreshSecret,
          ...(issuer ? { issuer } : {}),
          ...(audience ? { audience } : {}),
        },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (
      payload.token_type !== 'refresh' ||
      payload.actor_type !== 'customer' ||
      !payload.sub
    ) {
      throw new UnauthorizedException('Invalid refresh token payload');
    }

    const found = await this.customerAuthRepository.findCustomerById(
      payload.sub,
    );
    if (!found) {
      throw new UnauthorizedException('Customer account not found');
    }

    return this.generateTokenPair(found.id, found.email);
  }

  async getMe(customerId: string): Promise<CustomerResponseDto> {
    const found =
      await this.customerAuthRepository.findCustomerById(customerId);
    if (!found) {
      throw new UnauthorizedException('Customer account not found');
    }
    return sanitizeCustomer(found);
  }

  async updateProfile(
    customerId: string,
    dto: CustomerUpdateProfileDto,
  ): Promise<CustomerResponseDto> {
    const existing =
      await this.customerAuthRepository.findCustomerById(customerId);
    if (!existing) {
      throw new NotFoundException('Customer account not found');
    }

    if (dto.phoneNumber && dto.phoneNumber !== existing.phoneNumber) {
      const phoneOwner =
        await this.customerAuthRepository.findCustomerByPhone(dto.phoneNumber);
      if (phoneOwner && phoneOwner.id !== customerId) {
        throw new ConflictException(
          'Customer with this phone number already exists',
        );
      }
    }

    const updatePayload: Partial<{
      fullName: string;
      phoneNumber: string | null;
      avatar: string | null;
    }> = {};

    if (dto.fullName !== undefined) updatePayload.fullName = dto.fullName;
    if (dto.phoneNumber !== undefined)
      updatePayload.phoneNumber = dto.phoneNumber;
    if (dto.avatar !== undefined) updatePayload.avatar = dto.avatar;

    if (Object.keys(updatePayload).length === 0) {
      return sanitizeCustomer(existing);
    }

    const updated = await this.customerAuthRepository.updateCustomerProfile(
      customerId,
      updatePayload,
    );

    if (!updated) {
      throw new NotFoundException('Customer account not found');
    }

    return sanitizeCustomer(updated);
  }

  async changePassword(
    customerId: string,
    dto: CustomerChangePasswordDto,
  ): Promise<{ message: string }> {
    const found =
      await this.customerAuthRepository.findCustomerById(customerId);
    if (!found) {
      throw new UnauthorizedException('Customer account not found');
    }

    const isCurrentValid = await this.passwordService.comparePassword(
      dto.currentPassword,
      found.password,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await this.passwordService.hashPassword(
      dto.newPassword,
    );

    await this.customerAuthRepository.updateCustomerPassword(
      customerId,
      hashedPassword,
    );

    return { message: 'Password updated successfully' };
  }

  async forgotPassword(
    _dto: CustomerForgotPasswordDto,
  ): Promise<{ message: string }> {
    return {
      message:
        'If an account exists for the provided details, password recovery instructions will be sent.',
    };
  }

  async resetPassword(
    _dto: CustomerResetPasswordDto,
  ): Promise<{ message: string }> {
    throw new NotImplementedException(
      'Password reset is not available yet: reset token storage and email/SMS provider are not configured.',
    );
  }
}
