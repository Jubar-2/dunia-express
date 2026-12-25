import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DiscountService } from './discount.service.js';
import type {
  DiscountDetail,
  DiscountRepository,
} from './discount.repository.js';

describe('DiscountService', () => {
  let service: DiscountService;
  let repository: {
    runInTransaction: ReturnType<typeof vi.fn>;
    findAllDiscounts: ReturnType<typeof vi.fn>;
    findDiscountById: ReturnType<typeof vi.fn>;
    findExistingCodes: ReturnType<typeof vi.fn>;
    validateTargetReferences: ReturnType<typeof vi.fn>;
    createDiscount: ReturnType<typeof vi.fn>;
    updateDiscount: ReturnType<typeof vi.fn>;
    deleteDiscount: ReturnType<typeof vi.fn>;
  };

  const mockTx = { __tx: true };

  const baseDiscount: DiscountDetail = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Summer Sale 20%',
    method: 'PRODUCT',
    type: 'CODE',
    status: 'ACTIVE',
    usageLimitTotal: 100,
    oncePerCustomer: false,
    startsAt: new Date('2026-12-23T00:00:00.000Z'),
    endsAt: new Date('2027-01-31T23:59:59.000Z'),
    createdAt: new Date('2026-12-23T00:00:00.000Z'),
    updatedAt: new Date('2026-12-23T00:00:00.000Z'),
    codes: [
      {
        id: '22222222-2222-4222-8222-222222222222',
        discountId: '11111111-1111-4111-8111-111111111111',
        code: 'SUMMER20',
        createdAt: new Date('2026-12-23T00:00:00.000Z'),
      },
    ],
    targets: [],
    productRule: {
      id: '33333333-3333-4333-8333-333333333333',
      discountId: '11111111-1111-4111-8111-111111111111',
      valueType: 'PERCENTAGE',
      value: '20',
      targetMode: 'ALL_PRODUCTS',
    },
    orderRule: null,
    buyXGetYRule: null,
    freeShippingRule: null,
    eligibility: {
      id: '44444444-4444-4444-8444-444444444444',
      discountId: '11111111-1111-4111-8111-111111111111',
      eligibilityType: 'EVERYONE',
      customerIds: [],
      segmentIds: [],
    },
    usedCount: 0,
  };

  beforeEach(() => {
    repository = {
      runInTransaction: vi.fn((cb: (tx: unknown) => Promise<unknown>) =>
        cb(mockTx),
      ),
      findAllDiscounts: vi.fn(),
      findDiscountById: vi.fn(),
      findExistingCodes: vi.fn().mockResolvedValue([]),
      validateTargetReferences: vi.fn().mockResolvedValue({
        missingProductIds: [],
        missingVariantIds: [],
        missingCollectionIds: [],
      }),
      createDiscount: vi.fn(),
      updateDiscount: vi.fn(),
      deleteDiscount: vi.fn(),
    };

    service = new DiscountService(repository as unknown as DiscountRepository);
  });

  describe('findAll', () => {
    it('delegates search, filter, and pagination query to repository', async () => {
      const paginated = {
        items: [baseDiscount],
        meta: { total: 1, page: 2, limit: 5, totalPages: 1 },
      };
      repository.findAllDiscounts.mockResolvedValue(paginated);

      const query = {
        search: 'summer',
        status: 'ACTIVE' as const,
        type: 'CODE' as const,
        method: 'PRODUCT' as const,
        page: 2,
        limit: 5,
      };
      const result = await service.findAll(query);

      expect(result).toEqual(paginated);
      expect(repository.findAllDiscounts).toHaveBeenCalledWith(query);
    });
  });

  describe('findById', () => {
    it('returns the discount when found', async () => {
      repository.findDiscountById.mockResolvedValue(baseDiscount);
      const result = await service.findById(baseDiscount.id);
      expect(result).toEqual(baseDiscount);
    });

    it('throws NotFoundException when missing', async () => {
      repository.findDiscountById.mockResolvedValue(null);
      await expect(service.findById('missing-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('creates a PRODUCT CODE discount with normalized unique codes', async () => {
      repository.createDiscount.mockResolvedValue(baseDiscount);

      const result = await service.create({
        title: '  Summer Sale 20%  ',
        method: 'PRODUCT',
        type: 'CODE',
        codes: [' summer20 ', 'SUMMER20', 'save20'],
        productRule: {
          valueType: 'PERCENTAGE',
          value: 20,
          targetMode: 'ALL_PRODUCTS',
        },
      });

      expect(result).toEqual(baseDiscount);
      expect(repository.findExistingCodes).toHaveBeenCalledWith(
        ['SUMMER20', 'SAVE20'],
        undefined,
        mockTx,
      );
      expect(repository.createDiscount).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Summer Sale 20%',
          method: 'PRODUCT',
          type: 'CODE',
          status: 'ACTIVE',
        }),
        expect.objectContaining({
          codes: ['SUMMER20', 'SAVE20'],
          productRule: {
            valueType: 'PERCENTAGE',
            value: 20,
            targetMode: 'ALL_PRODUCTS',
          },
          orderRule: null,
          buyXGetYRule: null,
          freeShippingRule: null,
          eligibility: { eligibilityType: 'EVERYONE' },
        }),
        mockTx,
      );
    });

    it('creates an ORDER AUTOMATIC discount', async () => {
      repository.createDiscount.mockResolvedValue({
        ...baseDiscount,
        method: 'ORDER',
        type: 'AUTOMATIC',
        codes: [],
        productRule: null,
      });

      await service.create({
        title: 'Spend 1000 save 100',
        method: 'ORDER',
        type: 'AUTOMATIC',
        orderRule: {
          valueType: 'AMOUNT_OFF',
          value: 100,
          requirementType: 'MINIMUM_AMOUNT',
          minimumAmount: 1000,
        },
      });

      expect(repository.createDiscount).toHaveBeenCalledWith(
        expect.objectContaining({ method: 'ORDER', type: 'AUTOMATIC' }),
        expect.objectContaining({
          codes: [],
          orderRule: {
            valueType: 'AMOUNT_OFF',
            value: 100,
            requirementType: 'MINIMUM_AMOUNT',
            minimumAmount: 1000,
          },
        }),
        mockTx,
      );
    });

    it('creates a BUY_X_GET_Y discount', async () => {
      repository.createDiscount.mockResolvedValue({
        ...baseDiscount,
        method: 'BUY_X_GET_Y',
        type: 'AUTOMATIC',
      });

      await service.create({
        title: 'Buy 2 Get 1 Free',
        method: 'BUY_X_GET_Y',
        type: 'AUTOMATIC',
        buyXGetYRule: {
          buyRequirement: 'QUANTITY',
          buyQuantity: 2,
          buyTargetMode: 'ALL_PRODUCTS',
          getQuantity: 1,
          getTargetMode: 'ALL_PRODUCTS',
          rewardType: 'FREE',
          rewardValue: 100,
        },
      });

      expect(repository.createDiscount).toHaveBeenCalledWith(
        expect.objectContaining({ method: 'BUY_X_GET_Y' }),
        expect.objectContaining({
          buyXGetYRule: expect.objectContaining({
            buyQuantity: 2,
            getQuantity: 1,
            rewardType: 'FREE',
          }),
        }),
        mockTx,
      );
    });

    it('creates a FREE_SHIPPING discount', async () => {
      repository.createDiscount.mockResolvedValue({
        ...baseDiscount,
        method: 'FREE_SHIPPING',
        type: 'AUTOMATIC',
      });

      await service.create({
        title: 'Free Shipping',
        method: 'FREE_SHIPPING',
        type: 'AUTOMATIC',
        freeShippingRule: { maximumShippingAmount: 200 },
      });

      expect(repository.createDiscount).toHaveBeenCalledWith(
        expect.objectContaining({ method: 'FREE_SHIPPING' }),
        expect.objectContaining({
          freeShippingRule: { maximumShippingAmount: 200 },
        }),
        mockTx,
      );
    });

    it('rejects CODE type when no codes are provided', async () => {
      await expect(
        service.create({
          title: 'Missing Code',
          method: 'PRODUCT',
          type: 'CODE',
          codes: ['   '],
          productRule: {
            valueType: 'AMOUNT_OFF',
            value: 50,
            targetMode: 'ALL_PRODUCTS',
          },
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException on duplicate codes', async () => {
      repository.findExistingCodes.mockResolvedValue(['SUMMER20']);

      await expect(
        service.create({
          title: 'Duplicate',
          method: 'PRODUCT',
          type: 'CODE',
          codes: ['summer20'],
          productRule: {
            valueType: 'PERCENTAGE',
            value: 15,
            targetMode: 'ALL_PRODUCTS',
          },
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects percentage value over 100', async () => {
      await expect(
        service.create({
          title: 'Too big',
          method: 'PRODUCT',
          type: 'AUTOMATIC',
          productRule: {
            valueType: 'PERCENTAGE',
            value: 120,
            targetMode: 'ALL_PRODUCTS',
          },
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects endsAt earlier than or equal to startsAt', async () => {
      await expect(
        service.create({
          title: 'Invalid dates',
          method: 'FREE_SHIPPING',
          type: 'AUTOMATIC',
          startsAt: '2027-01-10T00:00:00.000Z',
          endsAt: '2027-01-01T00:00:00.000Z',
          freeShippingRule: { maximumShippingAmount: 100 },
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects missing target references', async () => {
      repository.validateTargetReferences.mockResolvedValue({
        missingProductIds: ['55555555-5555-4555-8555-555555555555'],
        missingVariantIds: [],
        missingCollectionIds: [],
      });

      await expect(
        service.create({
          title: 'Bad target',
          method: 'PRODUCT',
          type: 'AUTOMATIC',
          productRule: {
            valueType: 'AMOUNT_OFF',
            value: 50,
            targetMode: 'SPECIFIC_TARGETS',
          },
          targets: [
            {
              targetGroup: 'PRODUCT',
              productId: '55555555-5555-4555-8555-555555555555',
            },
          ],
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('throws NotFoundException when discount does not exist', async () => {
      repository.findDiscountById.mockResolvedValue(null);
      await expect(
        service.update('missing-id', { title: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('updates fields, codes, and rule flags transactionally', async () => {
      repository.findDiscountById.mockResolvedValue(baseDiscount);
      repository.updateDiscount.mockResolvedValue({
        ...baseDiscount,
        title: 'Updated Title',
      });

      const result = await service.update(baseDiscount.id, {
        title: ' Updated Title ',
        codes: ['newcode'],
        productRule: {
          valueType: 'PERCENTAGE',
          value: 25,
          targetMode: 'ALL_PRODUCTS',
        },
      });

      expect(result.title).toBe('Updated Title');
      expect(repository.findExistingCodes).toHaveBeenCalledWith(
        ['NEWCODE'],
        baseDiscount.id,
        mockTx,
      );
      expect(repository.updateDiscount).toHaveBeenCalledWith(
        baseDiscount.id,
        expect.objectContaining({ title: 'Updated Title' }),
        expect.objectContaining({
          codes: ['NEWCODE'],
          productRule: {
            valueType: 'PERCENTAGE',
            value: 25,
            targetMode: 'ALL_PRODUCTS',
          },
        }),
        {
          replaceCodes: true,
          replaceTargets: false,
          replaceRules: true,
          replaceEligibility: false,
        },
        mockTx,
      );
    });

    it('rejects switching type to CODE without codes', async () => {
      repository.findDiscountById.mockResolvedValue({
        ...baseDiscount,
        type: 'AUTOMATIC',
        codes: [],
      });

      await expect(
        service.update(baseDiscount.id, { type: 'CODE' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects duplicate code belonging to another discount', async () => {
      repository.findDiscountById.mockResolvedValue(baseDiscount);
      repository.findExistingCodes.mockResolvedValue(['TAKEN10']);

      await expect(
        service.update(baseDiscount.id, { codes: ['taken10'] }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('delete', () => {
    it('deletes an existing discount', async () => {
      repository.findDiscountById.mockResolvedValue(baseDiscount);
      repository.deleteDiscount.mockResolvedValue(true);

      const result = await service.delete(baseDiscount.id);
      expect(result).toEqual({
        id: baseDiscount.id,
        message: 'Discount deleted successfully',
      });
      expect(repository.deleteDiscount).toHaveBeenCalledWith(baseDiscount.id);
    });

    it('throws NotFoundException when deleting missing discount', async () => {
      repository.findDiscountById.mockResolvedValue(null);
      await expect(service.delete('missing-id')).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.deleteDiscount).not.toHaveBeenCalled();
    });
  });
});
