import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductService } from './product.service.js';
import { ProductRepository } from './product.repository.js';

describe('ProductService', () => {
  let service: ProductService;
  let repository: ProductRepository;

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
    repository = {
      findAll: vi.fn(),
      findById: vi.fn(),
      findBySlug: vi.fn(),
      findCategoryById: vi.fn(),
      findBrandById: vi.fn(),
      findCollectionsByIds: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    } as unknown as ProductRepository;

    service = new ProductService(repository);
  });

  describe('findAll', () => {
    it('should return paginated products list', async () => {
      vi.mocked(repository.findAll).mockResolvedValue({
        items: [mockProduct],
        total: 1,
        page: 1,
        limit: 10,
      });

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.items).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.meta.totalPages).toBe(1);
    });
  });

  describe('findByIdOrSlug', () => {
    it('should find product by UUID', async () => {
      vi.mocked(repository.findById).mockResolvedValue(mockProduct);

      const result = await service.findByIdOrSlug(mockProduct.id);
      expect(result).toEqual(mockProduct);
      expect(repository.findById).toHaveBeenCalledWith(mockProduct.id);
    });

    it('should find product by slug if not a UUID', async () => {
      vi.mocked(repository.findBySlug).mockResolvedValue(mockProduct);

      const result = await service.findByIdOrSlug('test-product');
      expect(result).toEqual(mockProduct);
      expect(repository.findBySlug).toHaveBeenCalledWith('test-product');
    });

    it('should throw NotFoundException if product is not found', async () => {
      vi.mocked(repository.findBySlug).mockResolvedValue(null);

      await expect(service.findByIdOrSlug('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should auto-generate slug from title and create product', async () => {
      const userId = '91f9d835-4caa-4d1d-bfb0-630a4af08530';
      vi.mocked(repository.findBySlug).mockResolvedValue(null);
      vi.mocked(repository.create).mockResolvedValue(mockProduct);

      const result = await service.create(
        {
          title: 'New Shoe',
          regularPrice: 99.99,
          offerPrice: 79.99,
        },
        userId,
      );

      expect(result).toEqual(mockProduct);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId,
          title: 'New Shoe',
          slug: 'new-shoe',
          productType: 'PHYSICAL',
        }),
        [
          expect.objectContaining({
            sku: null,
            price: 99.99,
            compareAtPrice: 79.99,
          }),
        ],
        undefined,
        undefined,
        undefined,
        undefined,
      );
    });

    it('should set userId and explicit productType when provided', async () => {
      const userId = '91f9d835-4caa-4d1d-bfb0-630a4af08530';
      vi.mocked(repository.findBySlug).mockResolvedValue(null);
      vi.mocked(repository.create).mockResolvedValue({
        ...mockProduct,
        userId,
        productType: 'DIGITAL',
      });

      const result = await service.create(
        {
          title: 'E-Book',
          regularPrice: 19.99,
          productType: 'DIGITAL',
        },
        userId,
      );

      expect(result.productType).toBe('DIGITAL');
      expect(result.userId).toBe(userId);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId,
          title: 'E-Book',
          slug: 'e-book',
          productType: 'DIGITAL',
        }),
        [expect.objectContaining({ price: 19.99, sku: null })],
        undefined,
        undefined,
        undefined,
        undefined,
      );
    });

    it('should throw BadRequestException if offerPrice > regularPrice', async () => {
      await expect(
        service.create(
          {
            title: 'Invalid Price',
            regularPrice: 50.0,
            offerPrice: 60.0,
          },
          '91f9d835-4caa-4d1d-bfb0-630a4af08530',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if variants have duplicate SKUs', async () => {
      await expect(
        service.create(
          {
            title: 'Shoe',
            regularPrice: 50.0,
            variants: [
              { sku: 'SAME-SKU', price: 50 },
              { sku: 'same-sku', price: 50 },
            ],
          },
          '91f9d835-4caa-4d1d-bfb0-630a4af08530',
        ),
      ).rejects.toThrow(BadRequestException);
    });
    it('should create product with categoryId when category exists', async () => {
      const userId = '91f9d835-4caa-4d1d-bfb0-630a4af08530';
      const categoryId = 'c66922b9-e4a8-4ce6-9922-a9b0c74f518a';
      vi.mocked(repository.findBySlug).mockResolvedValue(null);
      vi.mocked(repository.findCategoryById).mockResolvedValue({
        id: categoryId,
        title: 'Shoes',
        metaTitle: null,
        metaDescription: null,
        metaKeywords: null,
        image: null,
        color: null,
        parentId: null,
        layer: 0,
      });
      vi.mocked(repository.create).mockResolvedValue({
        ...mockProduct,
        category: {
          id: categoryId,
          title: 'Shoes',
          metaTitle: null,
          metaDescription: null,
          metaKeywords: null,
          image: null,
          color: null,
          parentId: null,
          layer: 0,
        },
      });

      const result = await service.create(
        {
          title: 'New Shoe',
          regularPrice: 99.99,
          categoryId,
        },
        userId,
      );

      expect(repository.findCategoryById).toHaveBeenCalledWith(categoryId);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId,
          title: 'New Shoe',
          slug: 'new-shoe',
        }),
        [expect.objectContaining({ price: 99.99 })],
        undefined,
        categoryId,
        undefined,
        undefined,
      );
      expect(result.category?.id).toBe(categoryId);
    });

    it('should throw NotFoundException if categoryId does not exist', async () => {
      const categoryId = 'c66922b9-e4a8-4ce6-9922-a9b0c74f518a';
      vi.mocked(repository.findBySlug).mockResolvedValue(null);
      vi.mocked(repository.findCategoryById).mockResolvedValue(null);

      await expect(
        service.create(
          {
            title: 'New Shoe',
            regularPrice: 99.99,
            categoryId,
          },
          '91f9d835-4caa-4d1d-bfb0-630a4af08530',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if any collectionId does not exist', async () => {
      const collectionId = 'c66922b9-e4a8-4ce6-9922-a9b0c74f518b';
      vi.mocked(repository.findBySlug).mockResolvedValue(null);
      vi.mocked(repository.findCollectionsByIds).mockResolvedValue([]);

      await expect(
        service.create(
          {
            title: 'New Shoe',
            regularPrice: 99.99,
            collectionIds: [collectionId],
          },
          '91f9d835-4caa-4d1d-bfb0-630a4af08530',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update product successfully', async () => {
      vi.mocked(repository.findById).mockResolvedValue(mockProduct);
      vi.mocked(repository.update).mockResolvedValue({
        ...mockProduct,
        title: 'Updated Shoe',
        productType: 'DIGITAL',
      });

      const result = await service.update(mockProduct.id, {
        title: 'Updated Shoe',
        productType: 'DIGITAL',
      });

      expect(result.title).toBe('Updated Shoe');
      expect(result.productType).toBe('DIGITAL');
      expect(repository.update).toHaveBeenCalledWith(
        mockProduct.id,
        expect.objectContaining({
          title: 'Updated Shoe',
          productType: 'DIGITAL',
        }),
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
      );
    });

    it('should pass a null SKU through when clearing a variant SKU', async () => {
      vi.mocked(repository.findById).mockResolvedValue(mockProduct);
      vi.mocked(repository.update).mockResolvedValue(mockProduct);

      await service.update(mockProduct.id, {
        variants: [{ price: 25, sku: null }],
      });

      expect(repository.update).toHaveBeenCalledWith(
        mockProduct.id,
        expect.any(Object),
        [{ price: 25, sku: null }],
        undefined,
        undefined,
        undefined,
        undefined,
      );
    });

    it('should throw NotFoundException if updating non-existent product', async () => {
      vi.mocked(repository.findById).mockResolvedValue(null);

      await expect(
        service.update('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', {
          title: 'Updated',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('should delete product when found', async () => {
      vi.mocked(repository.findById).mockResolvedValue(mockProduct);
      vi.mocked(repository.delete).mockResolvedValue(true);

      const result = await service.delete(mockProduct.id);
      expect(result).toEqual({
        id: mockProduct.id,
        message: 'Product deleted successfully',
      });
    });

    it('should throw NotFoundException when deleting non-existent product', async () => {
      vi.mocked(repository.findById).mockResolvedValue(null);

      await expect(
        service.delete('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
