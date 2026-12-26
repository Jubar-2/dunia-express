import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { DRIZZLE } from '../database/database.constants.js';
import { CustomerAuthRepository } from './customer-auth.repository.js';

describe('CustomerAuthRepository DI (BUG-001)', () => {
  it('resolves using the DRIZZLE provider token', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CustomerAuthRepository,
        { provide: DRIZZLE, useValue: {} },
      ],
    }).compile();

    const repo = moduleRef.get(CustomerAuthRepository);
    expect(repo).toBeInstanceOf(CustomerAuthRepository);
  });
});
