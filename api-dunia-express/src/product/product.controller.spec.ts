import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductController } from './product.controller.js';
import { ProductService } from './product.service.js';

describe('ProductController', () => {
  let controller: ProductController;
  let service: ProductService;

  const mockProduct = {
    id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    userId: '91f9d835-4caa-4d1d-bfb0-630a4af08530',
    title: 'Test Product',
    slug: 'test-product',
    description: 'A test product description',
    regularPrice: '100.00',
    offerPrice: '80.00',
    status: 'ACTIVE' as const,
    productType: 'PHYSICAL' as const,
    brandId: null,
    metaTitle: null,
    metaDescription: null,
    metaKeywords: null,
    canonicalUrl: null,
    ogTitle: null,
    ogDescription: null,
    ogImage: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    brand: null,
    variants: [],
    images: [],
  };

  beforeEach(() => {
    service = {
      findAll: vi.fn(),
      findById: vi.fn(),
      findByIdOrSlug: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    } as unknown as ProductService;

    controller = new ProductController(service);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call productService.findAll with query', async () => {
      vi.mocked(service.findAll).mockResolvedValue({
        items: [mockProduct],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      });

      const result = await controller.findAll({ page: 1, limit: 10 });
      expect(result.items).toHaveLength(1);
      expect(service.findAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
    });
  });

  describe('findOne', () => {
    it('should call productService.findByIdOrSlug', async () => {
      vi.mocked(service.findByIdOrSlug).mockResolvedValue(mockProduct);

      const result = await controller.findOne(mockProduct.id);
      expect(result).toEqual(mockProduct);
      expect(service.findByIdOrSlug).toHaveBeenCalledWith(mockProduct.id);
    });
  });

  describe('create', () => {
    it('should call productService.create with DTO and userId', async () => {
      vi.mocked(service.create).mockResolvedValue(mockProduct);

      const dto = {
        title: 'New Shoe',
        regularPrice: 99.99,
      };
      const userId = '91f9d835-4caa-4d1d-bfb0-630a4af08530';

      const result = await controller.create(dto as any, userId);
      expect(result).toEqual(mockProduct);
      expect(service.create).toHaveBeenCalledWith(dto, userId);
    });
  });

  describe('update', () => {
    it('should call productService.update with id and DTO', async () => {
      vi.mocked(service.update).mockResolvedValue(mockProduct);

      const dto = { title: 'Updated' };
      const result = await controller.update(mockProduct.id, dto);
      expect(result).toEqual(mockProduct);
      expect(service.update).toHaveBeenCalledWith(mockProduct.id, dto);
    });
  });

  describe('delete', () => {
    it('should call productService.delete with id', async () => {
      vi.mocked(service.delete).mockResolvedValue({
        id: mockProduct.id,
        message: 'Product deleted successfully',
      });

      const result = await controller.delete(mockProduct.id);
      expect(result.id).toBe(mockProduct.id);
      expect(service.delete).toHaveBeenCalledWith(mockProduct.id);
    });
  });

  describe('uploadImages', () => {
    it('should return uploaded image URLs', () => {
      const files = [
        {
          filename: 'abc-123.png',
          originalname: 'shirt.png',
          mimetype: 'image/png',
          size: 1024,
        },
      ];

      const result = controller.uploadImages(files);
      expect(result).toEqual([
        {
          url: '/uploads/products/abc-123.png',
          filename: 'abc-123.png',
          originalName: 'shirt.png',
          mimetype: 'image/png',
          size: 1024,
        },
      ]);
    });
  });
});
