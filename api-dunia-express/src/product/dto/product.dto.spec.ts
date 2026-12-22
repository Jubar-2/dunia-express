import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateProductDto } from './create-product.dto.js';
import { UpdateProductDto } from './update-product.dto.js';
import { QueryProductDto } from './query-product.dto.js';

describe('Product DTO Validation', () => {
  describe('CreateProductDto', () => {
    it('should validate a valid product with default productType', async () => {
      const dto = plainToInstance(CreateProductDto, {
        title: 'Running Shoes',
        regularPrice: 120,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
      expect(dto.productType).toBe('PHYSICAL');
      expect(dto.status).toBe('DRAFT');
    });

    it('should allow optional buyAmount on product variants', async () => {
      const dto = plainToInstance(CreateProductDto, {
        title: 'Variant Cost Product',
        price: 25,
        variants: [
          { price: 25, quantity: 1, buyAmount: 10 },
          { price: 30, quantity: 2 },
        ],
      });

      const errors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      expect(errors).toHaveLength(0);
      expect(dto.variants?.[0].buyAmount).toBe(10);
      expect(dto.variants?.[1].buyAmount).toBeUndefined();
    });

    it('should normalize empty SKUs to null and allow omitted SKUs', async () => {
      const dto = plainToInstance(CreateProductDto, {
        title: 'Optional SKU Product',
        price: 25,
        sku: '   ',
        variants: [
          { price: 25, sku: '' },
          { price: 30 },
        ],
      });

      const errors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      expect(errors).toHaveLength(0);
      expect(dto.sku).toBeNull();
      expect(dto.variants?.[0].sku).toBeNull();
      expect(dto.variants?.[1].sku).toBeUndefined();
    });

    it('should validate DIGITAL productType and valid URLs', async () => {
      const dto = plainToInstance(CreateProductDto, {
        title: 'Digital Guide',
        regularPrice: 29.99,
        productType: 'DIGITAL',
        status: 'ACTIVE',
        canonicalUrl: 'https://example.com/products/digital-guide',
        ogImage: 'https://example.com/images/guide.png',
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should reject invalid productType', async () => {
      const dto = plainToInstance(CreateProductDto, {
        title: 'Invalid Type Product',
        regularPrice: 50,
        productType: 'SUBSCRIPTION',
      });

      const errors = await validate(dto);
      expect(errors.some((e) => e.property === 'productType')).toBe(true);
    });

    it('should reject invalid canonicalUrl and ogImage URLs', async () => {
      const dto = plainToInstance(CreateProductDto, {
        title: 'Bad URLs Product',
        regularPrice: 50,
        canonicalUrl: 'not-a-valid-url',
        ogImage: 'also-invalid',
      });

      const errors = await validate(dto);
      expect(errors.some((e) => e.property === 'canonicalUrl')).toBe(true);
      expect(errors.some((e) => e.property === 'ogImage')).toBe(true);
    });

    it('should reject non-whitelisted userId in body', async () => {
      const dto = plainToInstance(CreateProductDto, {
        title: 'Spoofed User Product',
        regularPrice: 50,
        userId: '91f9d835-4caa-4d1d-bfb0-630a4af08530',
      });

      const errors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      expect(errors.some((e) => e.property === 'userId')).toBe(true);
    });

    it('should treat empty optional strings as undefined and validate collectionIds', async () => {
      const dto = plainToInstance(CreateProductDto, {
        title: 'Clean Form Product',
        regularPrice: 120,
        offerPrice: '',
        slug: '',
        brandId: '',
        categoryId: '',
        canonicalUrl: '',
        ogImage: '',
        collectionIds: ['a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'],
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
      expect(dto.offerPrice).toBeUndefined();
      expect(dto.brandId).toBeUndefined();
      expect(dto.categoryId).toBeUndefined();
    });
  });

  describe('UpdateProductDto', () => {
    it('should allow partial updates without requiring all fields', async () => {
      const dto = plainToInstance(UpdateProductDto, {
        productType: 'DIGITAL',
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
      expect(dto.status).toBeUndefined();
      expect(dto.productType).toBe('DIGITAL');
    });
  });

  describe('QueryProductDto', () => {
    it('should validate productType and userId filters', async () => {
      const dto = plainToInstance(QueryProductDto, {
        productType: 'DIGITAL',
        userId: '91f9d835-4caa-4d1d-bfb0-630a4af08530',
        status: 'ACTIVE',
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should reject invalid productType and non-UUID userId', async () => {
      const dto = plainToInstance(QueryProductDto, {
        productType: 'INVALID',
        userId: 'not-a-uuid',
      });

      const errors = await validate(dto);
      expect(errors.some((e) => e.property === 'productType')).toBe(true);
      expect(errors.some((e) => e.property === 'userId')).toBe(true);
    });
  });
});
