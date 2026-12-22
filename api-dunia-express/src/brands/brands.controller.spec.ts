import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrandsController } from './brands.controller.js';
import { BrandsService } from './brands.service.js';
import type { BrandListItem } from './brands.repository.js';

describe('BrandsController', () => {
  let controller: BrandsController;
  let service: BrandsService;

  const mockBrand: BrandListItem = {
    id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    name: 'Apple',
    logo: '/uploads/apple.png',
    siteUrl: 'https://www.apple.com',
    status: 'active',
    featured: 'featured',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-02T00:00:00Z'),
    productsCount: 2,
  };

  beforeEach(() => {
    service = {
      findAll: vi.fn(),
      findOptions: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    } as unknown as BrandsService;

    controller = new BrandsController(service);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('lists brands with filters and pagination', async () => {
    const paginated = {
      items: [mockBrand],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    };
    vi.mocked(service.findAll).mockResolvedValue(paginated);

    const query = { page: 1, limit: 10, status: 'active' as const, featured: 'featured' as const };
    const result = await controller.findAll(query);
    expect(result).toEqual(paginated);
    expect(service.findAll).toHaveBeenCalledWith(query);
  });

  it('returns brand options filtered by status and search', async () => {
    vi.mocked(service.findOptions).mockResolvedValue([mockBrand]);

    const result = await controller.getOptions('active', 'app');
    expect(result).toEqual([mockBrand]);
    expect(service.findOptions).toHaveBeenCalledWith('active', 'app');
  });

  it('returns single brand by id', async () => {
    vi.mocked(service.findById).mockResolvedValue(mockBrand);

    const result = await controller.findOne(mockBrand.id);
    expect(result).toEqual(mockBrand);
    expect(service.findById).toHaveBeenCalledWith(mockBrand.id);
  });

  it('creates a brand', async () => {
    const dto = {
      name: 'Apple',
      logo: '/uploads/apple.png',
      siteUrl: 'https://www.apple.com',
      status: 'active' as const,
      featured: 'featured' as const,
    };
    vi.mocked(service.create).mockResolvedValue(mockBrand);

    const result = await controller.create(dto);
    expect(result).toEqual(mockBrand);
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('updates a brand', async () => {
    const dto = { status: 'inactive' as const };
    vi.mocked(service.update).mockResolvedValue({ ...mockBrand, status: 'inactive' });

    const result = await controller.update(mockBrand.id, dto);
    expect(result.status).toBe('inactive');
    expect(service.update).toHaveBeenCalledWith(mockBrand.id, dto);
  });

  it('deletes a brand', async () => {
    const res = { id: mockBrand.id, message: 'Brand deleted successfully' };
    vi.mocked(service.delete).mockResolvedValue(res);

    const result = await controller.delete(mockBrand.id);
    expect(result).toEqual(res);
    expect(service.delete).toHaveBeenCalledWith(mockBrand.id);
  });
});
