import { BadRequestException } from '@nestjs/common';
import { unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductController } from './product.controller.js';
import { ProductService } from './product.service.js';

const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52,
]);

describe('ProductController', () => {
  let controller: ProductController;
  let service: ProductService;

  const mockProduct = {
    id: 1,
    userId: '91f9d835-4caa-4d1d-bfb0-630a4af08530',
    title: 'Test Product',
    slug: 'test-product',
    description: 'A test product description',
    regularPrice: '100.00',
    offerPrice: '80.00',
    featured: false,
    status: 'ACTIVE' as const,
    productType: 'PHYSICAL' as const,
    brandId: null,
    productTypeId: null,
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
        meta: {
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });

      const result = await controller.findAll({ page: 1, limit: 10 });
      expect(result.items).toHaveLength(1);
      expect(service.findAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
    });
  });

  describe('findOne', () => {
    it('should call productService.findByIdOrSlug', async () => {
      vi.mocked(service.findByIdOrSlug).mockResolvedValue(mockProduct);

      const result = await controller.findOne(String(mockProduct.id));
      expect(result).toEqual(mockProduct);
      expect(service.findByIdOrSlug).toHaveBeenCalledWith(
        String(mockProduct.id),
      );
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
    it('accepts valid PNG image with matching extension and magic bytes (SEC-008)', () => {
      const files = [
        {
          originalname: 'shirt.png',
          mimetype: 'image/png',
          size: VALID_PNG_BUFFER.length,
          buffer: VALID_PNG_BUFFER,
        },
      ];

      const result = controller.uploadImages(files);
      const savedPath = join(
        process.cwd(),
        'uploads',
        'products',
        result[0].filename,
      );
      try {
        expect(result).toHaveLength(1);
        expect(result[0].filename).toMatch(/\.png$/);
        expect(result[0].url).toBe(`/uploads/products/${result[0].filename}`);
        expect(result[0].originalName).toBe('shirt.png');
        expect(result[0].mimetype).toBe('image/png');
        expect(result[0].size).toBe(VALID_PNG_BUFFER.length);
      } finally {
        unlinkSync(savedPath);
      }
    });

    it('rejects HTML file disguised with image/png MIME type (SEC-008)', () => {
      const htmlBuffer = Buffer.from('<script>alert(1)</script>');
      expect(() =>
        controller.uploadImages([
          {
            originalname: 'evil.html',
            mimetype: 'image/png',
            size: htmlBuffer.length,
            buffer: htmlBuffer,
          },
        ]),
      ).toThrow(BadRequestException);
    });

    it('rejects SVG file even when declared as image/png (SEC-008)', () => {
      const svgBuffer = Buffer.from('<svg onload="alert(1)"></svg>');
      expect(() =>
        controller.uploadImages([
          {
            originalname: 'xss.svg',
            mimetype: 'image/png',
            size: svgBuffer.length,
            buffer: svgBuffer,
          },
        ]),
      ).toThrow(BadRequestException);
    });

    it('rejects .png file whose magic bytes do not match PNG signature (SEC-008)', () => {
      const fakePngBuffer = Buffer.from('not a real png file payload');
      expect(() =>
        controller.uploadImages([
          {
            originalname: 'fake.png',
            mimetype: 'image/png',
            size: fakePngBuffer.length,
            buffer: fakePngBuffer,
          },
        ]),
      ).toThrow(BadRequestException);
    });

    it('sanitizes path traversal characters in originalName (SEC-008)', () => {
      const result = controller.uploadImages([
        {
          originalname: '../../etc/passwd.png',
          mimetype: 'image/png',
          size: VALID_PNG_BUFFER.length,
          buffer: VALID_PNG_BUFFER,
        },
      ]);
      const savedPath = join(
        process.cwd(),
        'uploads',
        'products',
        result[0].filename,
      );
      try {
        expect(result[0].filename).toMatch(/^[0-9a-f-]{36}\.png$/);
        expect(result[0].originalName).toBe('passwd.png');
      } finally {
        unlinkSync(savedPath);
      }
    });
  });
});
