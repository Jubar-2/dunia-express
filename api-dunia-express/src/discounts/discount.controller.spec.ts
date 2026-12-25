import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DiscountController } from './discount.controller.js';
import { DiscountService } from './discount.service.js';
import type { DiscountDetail } from './discount.repository.js';

describe('DiscountController', () => {
  let controller: DiscountController;
  let service: DiscountService;

  const mockDiscount: DiscountDetail = {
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
    service = {
      findAll: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    } as unknown as DiscountService;

    controller = new DiscountController(service);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should forward query parameters to discountService.findAll', async () => {
      const paginated = {
        items: [mockDiscount],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      vi.mocked(service.findAll).mockResolvedValue(paginated);

      const query = {
        page: 1,
        limit: 10,
        search: 'summer',
        status: 'ACTIVE' as const,
        type: 'CODE' as const,
        method: 'PRODUCT' as const,
      };
      const result = await controller.findAll(query);

      expect(result).toEqual(paginated);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('findOne', () => {
    it('should call discountService.findById', async () => {
      vi.mocked(service.findById).mockResolvedValue(mockDiscount);

      const result = await controller.findOne(mockDiscount.id);
      expect(result).toEqual(mockDiscount);
      expect(service.findById).toHaveBeenCalledWith(mockDiscount.id);
    });
  });

  describe('create', () => {
    it('should call discountService.create with dto', async () => {
      const dto = {
        title: 'Summer Sale 20%',
        method: 'PRODUCT' as const,
        type: 'CODE' as const,
        codes: ['SUMMER20'],
        productRule: {
          valueType: 'PERCENTAGE' as const,
          value: 20,
          targetMode: 'ALL_PRODUCTS' as const,
        },
      };
      vi.mocked(service.create).mockResolvedValue(mockDiscount);

      const result = await controller.create(dto);
      expect(result).toEqual(mockDiscount);
      expect(service.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('update', () => {
    it('should call discountService.update with id and dto', async () => {
      const dto = { title: 'Updated Summer Sale', status: 'DISABLED' as const };
      vi.mocked(service.update).mockResolvedValue({
        ...mockDiscount,
        ...dto,
      });

      const result = await controller.update(mockDiscount.id, dto);
      expect(result.title).toBe('Updated Summer Sale');
      expect(result.status).toBe('DISABLED');
      expect(service.update).toHaveBeenCalledWith(mockDiscount.id, dto);
    });
  });

  describe('delete', () => {
    it('should call discountService.delete with id', async () => {
      const response = {
        id: mockDiscount.id,
        message: 'Discount deleted successfully',
      };
      vi.mocked(service.delete).mockResolvedValue(response);

      const result = await controller.delete(mockDiscount.id);
      expect(result).toEqual(response);
      expect(service.delete).toHaveBeenCalledWith(mockDiscount.id);
    });
  });
});
