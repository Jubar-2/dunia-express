import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AbilitiesGuard } from '../casl/abilities/abilities.guard.js';
import { Action, CaslAbilityFactory } from '../casl/ability.factory.js';
import { CHECK_ABILITY } from '../casl/decorators/check-abilities.decorator.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  let controller: UsersController;
  let caslAbilityFactory: { createForUser: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    caslAbilityFactory = {
      createForUser: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            create: vi.fn(),
            findById: vi.fn(),
          },
        },
        {
          provide: CaslAbilityFactory,
          useValue: caslAbilityFactory,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('applies AbilitiesGuard and manage:all rule on POST /users (SEC-001)', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, controller.create);
    const rules = Reflect.getMetadata(CHECK_ABILITY, controller.create);

    expect(guards).toContain(AbilitiesGuard);
    expect(rules).toEqual([{ action: Action.Manage, subject: 'all' }]);
  });

  it('denies unauthorized actor via AbilitiesGuard on POST /users (SEC-001)', async () => {
    const reflector = new Reflector();
    const guard = new AbilitiesGuard(
      reflector,
      caslAbilityFactory as unknown as CaslAbilityFactory,
    );
    caslAbilityFactory.createForUser.mockResolvedValue({
      can: () => false,
    });

    const context = {
      getHandler: () => controller.create,
      getClass: () => UsersController,
      switchToHttp: () => ({
        getRequest: () => ({ user: { id: 'low-priv-user' } }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
