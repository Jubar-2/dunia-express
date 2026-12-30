import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProductService } from './product.service.js';
import type { ProductRepository } from './product.repository.js';
import type { RedisService } from '../redis/redis.service.js';

describe('ProductService - Variant-Centric Creation', () => {
  let service: ProductService;
  let repository: {
    findBySlug: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };

  const userId = '91f9d835-4caa-4d1d-bfb0-630a4af08530';

  beforeEach(() => {
    repository = {
      findBySlug: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (productData, variants) => ({
        id: 'prod-1',
        ...productData,
        variants: variants ?? [],
        images: [],
      })),
    };
    const redisService = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue(true),
      del: vi.fn().mockResolvedValue(1),
      ttl: vi.fn().mockResolvedValue(300),
    } as unknown as RedisService;
    service = new ProductService(
      repository as unknown as ProductRepository,
      redisService,
    );
  });

  it('Test A: creates one default variant when no variants are provided', async () => {
    await service.create(
      {
        title: 'Classic Tee',
        regularPrice: 29.99,
        offerPrice: 24.99,
      },
      userId,
    );

    expect(repository.create).toHaveBeenCalledTimes(1);
    const [, variantsArg] = repository.create.mock.calls[0];
    expect(variantsArg).toHaveLength(1);
    expect(variantsArg[0]).toEqual({
      sku: 'CLASSIC-TEE-DEFAULT',
      price: 29.99,
      compareAtPrice: 24.99,
      quantity: 0,
      taxAmount: 0,
    });
  });

  it('Test B: creates all 3 variants independently when 3 variants are provided', async () => {
    const variants = [
      { sku: 'TEE-S', price: 29.99, quantity: 10, taxAmount: 2.5 },
      { sku: 'TEE-M', price: 31.99, quantity: 15, taxAmount: 2.7 },
      { sku: 'TEE-L', price: 33.99, quantity: 8, taxAmount: 2.9 },
    ];

    await service.create(
      {
        title: 'Classic Tee',
        regularPrice: 29.99,
        variants,
      },
      userId,
    );

    expect(repository.create).toHaveBeenCalledTimes(1);
    const [, variantsArg] = repository.create.mock.calls[0];
    expect(variantsArg).toHaveLength(3);
    expect(variantsArg).toEqual(variants);
  });
});
