import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BRANDS_CACHE_KEY,
  BRANDS_CACHE_TTL_SECONDS,
  BrandsService,
} from './brands.service.js';
import {
  BrandsRepository,
  type BrandListItem,
} from './brands.repository.js';
import { RedisService } from '../redis/redis.service.js';

describe('BrandsService', () => {
  let service: BrandsService;
  let repository: BrandsRepository;
  let redisService: RedisService;

  const mockBrand: BrandListItem = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Apple',
    logo: '/uploads/apple.png',
    siteUrl: 'https://www.apple.com',
    status: 'active',
    featured: 'featured',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-02T00:00:00Z'),
    productsCount: 0,
  };

  beforeEach(() => {
    repository = {
      findAllBrands: vi.fn(),
      findBrandOptions: vi.fn(),
      findBrandById: vi.fn(),
      findBrandByName: vi.fn().mockResolvedValue(null),
      createBrand: vi.fn(),
      updateBrand: vi.fn(),
      deleteBrand: vi.fn(),
    } as unknown as BrandsRepository;

    redisService = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue(true),
      del: vi.fn().mockResolvedValue(1),
      delByPattern: vi.fn().mockResolvedValue(0),
      ttl: vi.fn().mockResolvedValue(BRANDS_CACHE_TTL_SECONDS),
    } as unknown as RedisService;

    service = new BrandsService(repository, redisService);
  });

  describe('Redis caching (15-day TTL)', () => {
    it('caches findAll under "brands" key for 15 days and returns cached value on hit', async () => {
      const paginated = {
        items: [mockBrand],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      vi.mocked(repository.findAllBrands).mockResolvedValue(paginated);

      const first = await service.findAll();
      expect(first).toEqual(paginated);
      expect(redisService.set).toHaveBeenCalledWith(
        BRANDS_CACHE_KEY,
        JSON.stringify(paginated),
        1_296_000,
      );

      vi.mocked(repository.findAllBrands).mockClear();
      vi.mocked(redisService.get).mockResolvedValue(JSON.stringify(paginated));

      const second = await service.findAll();
      expect(second).toEqual(JSON.parse(JSON.stringify(paginated)));
      expect(repository.findAllBrands).not.toHaveBeenCalled();
    });

    it('invalidates brands cache after create, update, and delete', async () => {
      vi.mocked(repository.createBrand).mockResolvedValue(mockBrand);
      vi.mocked(repository.findBrandById).mockResolvedValue(mockBrand);
      vi.mocked(repository.updateBrand).mockResolvedValue(mockBrand);
      vi.mocked(repository.deleteBrand).mockResolvedValue(true);

      await service.create({ name: 'Apple' });
      expect(redisService.del).toHaveBeenCalledWith(BRANDS_CACHE_KEY);
      expect(redisService.delByPattern).toHaveBeenCalledWith(
        `${BRANDS_CACHE_KEY}:*`,
      );

      vi.mocked(redisService.del).mockClear();
      vi.mocked(redisService.delByPattern).mockClear();
      await service.update(mockBrand.id, { status: 'inactive' });
      expect(redisService.del).toHaveBeenCalledWith(BRANDS_CACHE_KEY);
      expect(redisService.delByPattern).toHaveBeenCalledWith(
        `${BRANDS_CACHE_KEY}:*`,
      );

      vi.mocked(redisService.del).mockClear();
      vi.mocked(redisService.delByPattern).mockClear();
      await service.delete(mockBrand.id);
      expect(redisService.del).toHaveBeenCalledWith(BRANDS_CACHE_KEY);
      expect(redisService.delByPattern).toHaveBeenCalledWith(
        `${BRANDS_CACHE_KEY}:*`,
      );
    });

    it('does not invalidate brands cache when delete is blocked', async () => {
      vi.mocked(repository.findBrandById).mockResolvedValue({
        ...mockBrand,
        productsCount: 2,
      });

      await expect(service.delete(mockBrand.id)).rejects.toThrow(
        ConflictException,
      );
      expect(redisService.del).not.toHaveBeenCalled();
      expect(redisService.delByPattern).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('forwards search, status, featured, sorting, and pagination', async () => {
      const paginated = {
        items: [mockBrand],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      vi.mocked(repository.findAllBrands).mockResolvedValue(paginated);

      const query = {
        search: 'app',
        status: 'active' as const,
        featured: 'featured' as const,
        page: 1,
        limit: 10,
        sortBy: 'name' as const,
        sortOrder: 'asc' as const,
      };
      const result = await service.findAll(query);
      expect(result).toEqual(paginated);
      expect(repository.findAllBrands).toHaveBeenCalledWith(query);
    });
  });

  describe('findOptions', () => {
    it('returns filtered brand options', async () => {
      const opts = [
        {
          id: mockBrand.id,
          name: mockBrand.name,
          logo: mockBrand.logo,
          status: mockBrand.status,
          featured: mockBrand.featured,
          productsCount: 0,
        },
      ];
      vi.mocked(repository.findBrandOptions).mockResolvedValue(opts);

      const result = await service.findOptions('active', 'app');
      expect(result).toEqual(opts);
      expect(repository.findBrandOptions).toHaveBeenCalledWith('active', 'app');
    });
  });

  describe('findById', () => {
    it('returns brand when found', async () => {
      vi.mocked(repository.findBrandById).mockResolvedValue(mockBrand);
      await expect(service.findById(mockBrand.id)).resolves.toEqual(mockBrand);
    });

    it('throws NotFoundException when missing', async () => {
      vi.mocked(repository.findBrandById).mockResolvedValue(null);
      await expect(service.findById('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('creates a brand with trimmed values and defaults', async () => {
      vi.mocked(repository.createBrand).mockResolvedValue(mockBrand);

      const result = await service.create({
        name: ' Apple ',
        logo: ' /uploads/apple.png ',
        siteUrl: ' https://www.apple.com ',
      });

      expect(result).toEqual(mockBrand);
      expect(repository.createBrand).toHaveBeenCalledWith({
        name: 'Apple',
        logo: '/uploads/apple.png',
        siteUrl: 'https://www.apple.com',
        status: 'active',
        featured: 'standard',
      });
    });

    it('rejects blank brand name', async () => {
      await expect(service.create({ name: '   ' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects duplicate brand name (case-insensitive)', async () => {
      vi.mocked(repository.findBrandByName).mockResolvedValue(mockBrand);
      await expect(service.create({ name: 'apple' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('update', () => {
    it('updates provided fields cleanly', async () => {
      vi.mocked(repository.findBrandById).mockResolvedValue(mockBrand);
      vi.mocked(repository.updateBrand).mockResolvedValue({
        ...mockBrand,
        status: 'inactive',
        featured: 'standard',
      });

      const result = await service.update(mockBrand.id, {
        status: 'inactive',
        featured: 'standard',
      });

      expect(result.status).toBe('inactive');
      expect(repository.updateBrand).toHaveBeenCalledWith(
        mockBrand.id,
        expect.objectContaining({
          status: 'inactive',
          featured: 'standard',
        }),
      );
    });

    it('throws ConflictException when renaming to an existing brand name', async () => {
      vi.mocked(repository.findBrandById).mockResolvedValue(mockBrand);
      vi.mocked(repository.findBrandByName).mockResolvedValue({
        ...mockBrand,
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Samsung',
      });

      await expect(
        service.update(mockBrand.id, { name: 'Samsung' }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException if brand does not exist', async () => {
      vi.mocked(repository.findBrandById).mockResolvedValue(null);
      await expect(
        service.update(mockBrand.id, { name: 'Sony' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('deletes brand when no products reference it', async () => {
      vi.mocked(repository.findBrandById).mockResolvedValue(mockBrand);
      vi.mocked(repository.deleteBrand).mockResolvedValue(true);

      const result = await service.delete(mockBrand.id);
      expect(result).toEqual({
        id: mockBrand.id,
        message: 'Brand deleted successfully',
      });
      expect(repository.deleteBrand).toHaveBeenCalledWith(mockBrand.id);
    });

    it('blocks deletion when products reference the brand', async () => {
      vi.mocked(repository.findBrandById).mockResolvedValue({
        ...mockBrand,
        productsCount: 4,
      });

      await expect(service.delete(mockBrand.id)).rejects.toThrow(
        ConflictException,
      );
      expect(repository.deleteBrand).not.toHaveBeenCalled();
    });
  });
});
