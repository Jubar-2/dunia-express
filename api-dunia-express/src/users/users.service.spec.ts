import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UsersService } from './users.service.js';
import { UsersRepository } from './users.repository.js';
import { PasswordService } from '../common/security/password/password.service.js';

const mockUser = {
  id: 'user-1',
  fullName: 'Alice Example',
  email: 'alice@example.com',
  password: '$2b$10$hashedpasswordvalue',
  phone: '+8801700000000',
  avatar: null,
  status: 'active' as const,
  roll: 'role-staff-id',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  deletedAt: null,
};

describe('UsersService', () => {
  let service: UsersService;
  let repository: {
    findByEmail: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    findRoleById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let passwordService: {
    hashPassword: ReturnType<typeof vi.fn>;
    comparePassword: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    repository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      findById: vi.fn().mockResolvedValue(null),
      findRoleById: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(mockUser),
    };
    passwordService = {
      hashPassword: vi.fn().mockResolvedValue('$2b$10$hashedpasswordvalue'),
      comparePassword: vi.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: repository },
        { provide: PasswordService, useValue: passwordService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('does not log plaintext passwords and returns sanitized user without password hash (SEC-002, SEC-004)', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const result = await service.create({
        fullName: 'Alice Example',
        email: 'Alice@Example.com',
        password: 'SuperSecretPassword123',
      });

      expect(logSpy).not.toHaveBeenCalled();
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'alice@example.com',
          password: '$2b$10$hashedpasswordvalue',
          status: 'active',
        }),
      );
      expect(result).not.toHaveProperty('password');
      expect(result).not.toHaveProperty('roll');
      expect(result).not.toHaveProperty('status');
      expect(result).not.toHaveProperty('deletedAt');
      expect(result.id).toBe('user-1');
    } finally {
      logSpy.mockRestore();
    }
  });

  it('throws ConflictException when email already exists', async () => {
    repository.findByEmail.mockResolvedValue(mockUser);

    await expect(
      service.create({
        fullName: 'Alice Example',
        email: 'alice@example.com',
        password: 'SuperSecretPassword123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects non-existent role ID (SEC-001)', async () => {
    repository.findRoleById.mockResolvedValue(null);

    await expect(
      service.create(
        {
          fullName: 'Alice Example',
          email: 'alice@example.com',
          password: 'SuperSecretPassword123',
          roll: '00000000-0000-4000-8000-000000000099',
        },
        'actor-admin-id',
      ),
    ).rejects.toThrow(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('forbids non-owner actor from assigning owner role (SEC-001)', async () => {
    repository.findRoleById
      .mockResolvedValueOnce({ id: 'role-owner-id', name: 'owner' })
      .mockResolvedValueOnce({ id: 'role-admin-id', name: 'admin' });
    repository.findById.mockResolvedValue({
      ...mockUser,
      id: 'actor-admin-id',
      roll: 'role-admin-id',
    });

    await expect(
      service.create(
        {
          fullName: 'Alice Example',
          email: 'alice@example.com',
          password: 'SuperSecretPassword123',
          roll: 'role-owner-id',
        },
        'actor-admin-id',
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('allows owner actor to assign owner role (SEC-001)', async () => {
    repository.findRoleById
      .mockResolvedValueOnce({ id: 'role-owner-id', name: 'owner' })
      .mockResolvedValueOnce({ id: 'role-owner-id', name: 'owner' });
    repository.findById.mockResolvedValue({
      ...mockUser,
      id: 'actor-owner-id',
      roll: 'role-owner-id',
    });

    const result = await service.create(
      {
        fullName: 'Alice Example',
        email: 'alice@example.com',
        password: 'SuperSecretPassword123',
        roll: 'role-owner-id',
      },
      'actor-owner-id',
    );
    expect(result.id).toBe('user-1');
    expect(result).not.toHaveProperty('password');
  });

  it('findById returns sanitized user without password hash (SEC-004)', async () => {
    repository.findById.mockResolvedValue(mockUser);
    const result = await service.findById('user-1');
    expect(result).not.toHaveProperty('password');
    expect(result.email).toBe('alice@example.com');
  });
});
