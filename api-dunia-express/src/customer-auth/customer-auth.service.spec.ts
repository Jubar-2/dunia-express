import {
  ConflictException,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PasswordService } from '../common/security/password/password.service.js';
import type { Customer } from '../database/schema/customer.schema.js';
import type { CustomerAuthRepository } from './customer-auth.repository.js';
import { CustomerAuthService } from './customer-auth.service.js';

const mockCustomer: Customer = {
  id: '11111111-1111-4111-8111-111111111111',
  orderAddressId: null,
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  phoneNumber: '+8801700000000',
  password: 'hashed-password',
  avatar: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('CustomerAuthService', () => {
  let service: CustomerAuthService;
  let repository: {
    findCustomerByEmail: ReturnType<typeof vi.fn>;
    findCustomerByPhone: ReturnType<typeof vi.fn>;
    findCustomerById: ReturnType<typeof vi.fn>;
    createCustomer: ReturnType<typeof vi.fn>;
    updateCustomerProfile: ReturnType<typeof vi.fn>;
    updateCustomerPassword: ReturnType<typeof vi.fn>;
  };
  let passwordService: {
    hashPassword: ReturnType<typeof vi.fn>;
    comparePassword: ReturnType<typeof vi.fn>;
  };
  let configService: {
    get: ReturnType<typeof vi.fn>;
    getOrThrow: ReturnType<typeof vi.fn>;
  };
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
    verifyAsync: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repository = {
      findCustomerByEmail: vi.fn(),
      findCustomerByPhone: vi.fn(),
      findCustomerById: vi.fn(),
      createCustomer: vi.fn(),
      updateCustomerProfile: vi.fn(),
      updateCustomerPassword: vi.fn(),
    };
    passwordService = {
      hashPassword: vi.fn().mockResolvedValue('hashed-password'),
      comparePassword: vi.fn(),
    };
    configService = {
      get: vi.fn((key: string) => {
        if (key === 'JWT_ACCESS_EXPIRES_IN') return '15m';
        if (key === 'JWT_REFRESH_EXPIRES_IN') return '7d';
        return undefined;
      }),
      getOrThrow: vi.fn((key: string) => `secret-for-${key}`),
    };
    jwtService = {
      signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
      verifyAsync: vi.fn(),
    };

    service = new CustomerAuthService(
      repository as unknown as CustomerAuthRepository,
      passwordService as unknown as PasswordService,
      configService as unknown as ConfigService,
      jwtService as unknown as JwtService,
    );
  });

  describe('register', () => {
    it('registers a new customer, omits password, and returns tokens', async () => {
      repository.findCustomerByEmail.mockResolvedValue(null);
      repository.findCustomerByPhone.mockResolvedValue(null);
      repository.createCustomer.mockResolvedValue(mockCustomer);

      const result = await service.register({
        fullName: 'Jane Doe',
        email: 'Jane@Example.com ',
        phoneNumber: '+8801700000000',
        password: 'StrongPassword123!',
      });

      expect(repository.findCustomerByEmail).toHaveBeenCalledWith(
        'jane@example.com',
      );
      expect(passwordService.hashPassword).toHaveBeenCalledWith(
        'StrongPassword123!',
      );
      expect(result.customer).not.toHaveProperty('password');
      expect(result.accessToken).toBe('signed-jwt-token');
      expect(result.refreshToken).toBe('signed-jwt-token');
    });

    it('throws ConflictException on duplicate email', async () => {
      repository.findCustomerByEmail.mockResolvedValue(mockCustomer);

      await expect(
        service.register({
          fullName: 'Jane Doe',
          email: 'jane@example.com',
          password: 'StrongPassword123!',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ConflictException on duplicate phone number', async () => {
      repository.findCustomerByEmail.mockResolvedValue(null);
      repository.findCustomerByPhone.mockResolvedValue(mockCustomer);

      await expect(
        service.register({
          fullName: 'Jane Doe',
          email: 'new@example.com',
          phoneNumber: '+8801700000000',
          password: 'StrongPassword123!',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('logs in with valid email and password', async () => {
      repository.findCustomerByEmail.mockResolvedValue(mockCustomer);
      passwordService.comparePassword.mockResolvedValue(true);

      const result = await service.login({
        email: 'jane@example.com',
        password: 'StrongPassword123!',
      });

      expect(result.customer.id).toBe(mockCustomer.id);
      expect(result.customer).not.toHaveProperty('password');
      expect(result.accessToken).toBe('signed-jwt-token');
    });

    it('logs in with valid phoneNumber and password', async () => {
      repository.findCustomerByPhone.mockResolvedValue(mockCustomer);
      passwordService.comparePassword.mockResolvedValue(true);

      const result = await service.login({
        phoneNumber: '+8801700000000',
        password: 'StrongPassword123!',
      });

      expect(result.customer.email).toBe(mockCustomer.email);
    });

    it('rejects invalid credentials with generic UnauthorizedException', async () => {
      repository.findCustomerByEmail.mockResolvedValue(mockCustomer);
      passwordService.comparePassword.mockResolvedValue(false);

      await expect(
        service.login({
          email: 'jane@example.com',
          password: 'wrong-password',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('issues a new token pair for a valid customer refresh token', async () => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: mockCustomer.id,
        jti: 'jti-1',
        token_type: 'refresh',
        actor_type: 'customer',
      });
      repository.findCustomerById.mockResolvedValue(mockCustomer);

      const tokens = await service.refresh('valid-refresh-token');
      expect(tokens.accessToken).toBe('signed-jwt-token');
      expect(tokens.refreshToken).toBe('signed-jwt-token');
    });

    it('rejects non-customer or access tokens sent to refresh', async () => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: mockCustomer.id,
        jti: 'jti-1',
        token_type: 'refresh',
        actor_type: 'admin',
      });

      await expect(service.refresh('admin-refresh-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('profile and password management', () => {
    it('getMe returns sanitized customer', async () => {
      repository.findCustomerById.mockResolvedValue(mockCustomer);
      const result = await service.getMe(mockCustomer.id);
      expect(result.id).toBe(mockCustomer.id);
      expect(result).not.toHaveProperty('password');
    });

    it('updateProfile updates permitted fields', async () => {
      repository.findCustomerById.mockResolvedValue(mockCustomer);
      repository.updateCustomerProfile.mockResolvedValue({
        ...mockCustomer,
        fullName: 'Jane Updated',
      });

      const result = await service.updateProfile(mockCustomer.id, {
        fullName: 'Jane Updated',
      });
      expect(result.fullName).toBe('Jane Updated');
    });

    it('changePassword verifies current password and hashes new one', async () => {
      repository.findCustomerById.mockResolvedValue(mockCustomer);
      passwordService.comparePassword.mockResolvedValue(true);
      passwordService.hashPassword.mockResolvedValue('new-hash');
      repository.updateCustomerPassword.mockResolvedValue(mockCustomer);

      const result = await service.changePassword(mockCustomer.id, {
        currentPassword: 'old-password',
        newPassword: 'NewStrongPassword123!',
      });
      expect(repository.updateCustomerPassword).toHaveBeenCalledWith(
        mockCustomer.id,
        'new-hash',
      );
      expect(result.message).toBe('Password updated successfully');
    });

    it('forgotPassword returns generic message without revealing account existence', async () => {
      const result = await service.forgotPassword({
        email: 'unknown@example.com',
      });
      expect(result.message).toContain('If an account exists');
    });

    it('resetPassword throws NotImplementedException until infrastructure is configured', async () => {
      await expect(
        service.resetPassword({
          token: 'dummy-token',
          newPassword: 'NewStrongPassword123!',
        }),
      ).rejects.toThrow(NotImplementedException);
    });
  });
});
