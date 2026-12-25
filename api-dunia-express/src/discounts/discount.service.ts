import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { NewDiscount } from '../database/schema/index.js';
import {
  DiscountRepository,
  type DiscountDetail,
  type PaginatedDiscountsResult,
} from './discount.repository.js';
import type {
  CreateDiscountDto,
  DiscountMethod,
  DiscountTargetDto,
  QueryDiscountDto,
} from './dto/create-discount.dto.js';
import type { UpdateDiscountDto } from './dto/update-discount.dto.js';

@Injectable()
export class DiscountService {
  constructor(private readonly discountRepository: DiscountRepository) {}

  private validateSchedule(
    startsAt?: Date | null,
    endsAt?: Date | null,
  ): void {
    if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
      throw new BadRequestException('endsAt must be later than startsAt');
    }
  }

  private validateMethodRule(
    method: DiscountMethod,
    payload: {
      productRule?: CreateDiscountDto['productRule'];
      orderRule?: CreateDiscountDto['orderRule'];
      buyXGetYRule?: CreateDiscountDto['buyXGetYRule'];
      freeShippingRule?: CreateDiscountDto['freeShippingRule'];
    },
  ): void {
    switch (method) {
      case 'PRODUCT':
        if (!payload.productRule) {
          throw new BadRequestException(
            'productRule is required when method is PRODUCT',
          );
        }
        if (
          payload.productRule.valueType === 'PERCENTAGE' &&
          payload.productRule.value > 100
        ) {
          throw new BadRequestException(
            'Percentage discount value cannot exceed 100',
          );
        }
        break;
      case 'ORDER':
        if (!payload.orderRule) {
          throw new BadRequestException(
            'orderRule is required when method is ORDER',
          );
        }
        if (
          payload.orderRule.valueType === 'PERCENTAGE' &&
          payload.orderRule.value > 100
        ) {
          throw new BadRequestException(
            'Percentage discount value cannot exceed 100',
          );
        }
        if (
          payload.orderRule.requirementType === 'MINIMUM_AMOUNT' &&
          payload.orderRule.minimumAmount == null
        ) {
          throw new BadRequestException(
            'minimumAmount is required for MINIMUM_AMOUNT requirementType',
          );
        }
        if (
          payload.orderRule.requirementType === 'MINIMUM_QUANTITY' &&
          payload.orderRule.minimumQuantity == null
        ) {
          throw new BadRequestException(
            'minimumQuantity is required for MINIMUM_QUANTITY requirementType',
          );
        }
        break;
      case 'BUY_X_GET_Y':
        if (!payload.buyXGetYRule) {
          throw new BadRequestException(
            'buyXGetYRule is required when method is BUY_X_GET_Y',
          );
        }
        if (
          payload.buyXGetYRule.buyRequirement === 'QUANTITY' &&
          payload.buyXGetYRule.buyQuantity == null
        ) {
          throw new BadRequestException(
            'buyQuantity is required when buyRequirement is QUANTITY',
          );
        }
        if (
          payload.buyXGetYRule.buyRequirement === 'AMOUNT' &&
          payload.buyXGetYRule.buyAmount == null
        ) {
          throw new BadRequestException(
            'buyAmount is required when buyRequirement is AMOUNT',
          );
        }
        if (
          payload.buyXGetYRule.rewardType === 'PERCENTAGE' &&
          payload.buyXGetYRule.rewardValue > 100
        ) {
          throw new BadRequestException(
            'Percentage rewardValue cannot exceed 100',
          );
        }
        break;
      case 'FREE_SHIPPING':
        if (!payload.freeShippingRule) {
          throw new BadRequestException(
            'freeShippingRule is required when method is FREE_SHIPPING',
          );
        }
        break;
    }
  }

  private validateTargetShapes(targets: DiscountTargetDto[]): void {
    for (const target of targets) {
      if (target.targetGroup === 'PRODUCT' && !target.productId) {
        throw new BadRequestException(
          'productId is required for PRODUCT targetGroup',
        );
      }
      if (target.targetGroup === 'VARIANT' && !target.variantId) {
        throw new BadRequestException(
          'variantId is required for VARIANT targetGroup',
        );
      }
      if (target.targetGroup === 'COLLECTION' && !target.collectionId) {
        throw new BadRequestException(
          'collectionId is required for COLLECTION targetGroup',
        );
      }
    }
  }

  async findAll(query?: QueryDiscountDto): Promise<PaginatedDiscountsResult> {
    return this.discountRepository.findAllDiscounts(query);
  }

  async findById(id: string): Promise<DiscountDetail> {
    const discount = await this.discountRepository.findDiscountById(id);
    if (!discount) {
      throw new NotFoundException(`Discount with ID '${id}' not found`);
    }
    return discount;
  }

  async create(dto: CreateDiscountDto): Promise<DiscountDetail> {
    const title = dto.title.trim();
    if (!title) {
      throw new BadRequestException('Discount title cannot be empty');
    }

    const startsAt = dto.startsAt ? new Date(dto.startsAt) : null;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : null;
    this.validateSchedule(startsAt, endsAt);

    this.validateMethodRule(dto.method, dto);

    const normalizedCodes = [
      ...new Set(
        (dto.codes ?? []).map((c) => c.trim().toUpperCase()).filter(Boolean),
      ),
    ];
    if (dto.type === 'CODE' && normalizedCodes.length === 0) {
      throw new BadRequestException(
        'At least one discount code is required when type is CODE',
      );
    }

    if (dto.targets?.length) {
      this.validateTargetShapes(dto.targets);
    }

    return this.discountRepository.runInTransaction(async (tx) => {
      if (dto.type === 'CODE' && normalizedCodes.length > 0) {
        const existingCodes = await this.discountRepository.findExistingCodes(
          normalizedCodes,
          undefined,
          tx,
        );
        if (existingCodes.length > 0) {
          throw new ConflictException(
            `Discount code(s) already exist: ${existingCodes.join(', ')}`,
          );
        }
      }

      if (dto.targets?.length) {
        const missing = await this.discountRepository.validateTargetReferences(
          dto.targets,
          tx,
        );
        if (
          missing.missingProductIds.length ||
          missing.missingVariantIds.length ||
          missing.missingCollectionIds.length
        ) {
          throw new BadRequestException('One or more target IDs do not exist');
        }
      }

      const data: NewDiscount = {
        title,
        method: dto.method,
        type: dto.type,
        status: dto.status ?? 'ACTIVE',
        usageLimitTotal: dto.usageLimitTotal ?? null,
        oncePerCustomer: dto.oncePerCustomer ?? false,
        startsAt,
        endsAt,
      };

      return this.discountRepository.createDiscount(
        data,
        {
          codes: dto.type === 'CODE' ? normalizedCodes : [],
          targets: dto.targets ?? [],
          productRule: dto.method === 'PRODUCT' ? dto.productRule : null,
          orderRule: dto.method === 'ORDER' ? dto.orderRule : null,
          buyXGetYRule: dto.method === 'BUY_X_GET_Y' ? dto.buyXGetYRule : null,
          freeShippingRule:
            dto.method === 'FREE_SHIPPING' ? dto.freeShippingRule : null,
          eligibility: dto.eligibility ?? { eligibilityType: 'EVERYONE' },
        },
        tx,
      );
    });
  }

  async update(id: string, dto: UpdateDiscountDto): Promise<DiscountDetail> {
    return this.discountRepository.runInTransaction(async (tx) => {
      const existing = await this.discountRepository.findDiscountById(id, tx);
      if (!existing) {
        throw new NotFoundException(`Discount with ID '${id}' not found`);
      }

      const updateData: Partial<NewDiscount> = {};
      if (dto.title !== undefined) {
        const trimmed = dto.title.trim();
        if (!trimmed) {
          throw new BadRequestException('Discount title cannot be empty');
        }
        updateData.title = trimmed;
      }

      const nextMethod = dto.method ?? existing.method;
      const nextType = dto.type ?? existing.type;
      const nextStartsAt =
        dto.startsAt !== undefined
          ? dto.startsAt
            ? new Date(dto.startsAt)
            : null
          : existing.startsAt;
      const nextEndsAt =
        dto.endsAt !== undefined
          ? dto.endsAt
            ? new Date(dto.endsAt)
            : null
          : existing.endsAt;

      this.validateSchedule(nextStartsAt, nextEndsAt);

      if (dto.method !== undefined) updateData.method = dto.method;
      if (dto.type !== undefined) updateData.type = dto.type;
      if (dto.status !== undefined) updateData.status = dto.status;
      if (dto.usageLimitTotal !== undefined) {
        updateData.usageLimitTotal = dto.usageLimitTotal;
      }
      if (dto.oncePerCustomer !== undefined) {
        updateData.oncePerCustomer = dto.oncePerCustomer;
      }
      if (dto.startsAt !== undefined) updateData.startsAt = nextStartsAt;
      if (dto.endsAt !== undefined) updateData.endsAt = nextEndsAt;
      updateData.updatedAt = new Date();

      const replaceCodes = dto.codes !== undefined || dto.type !== undefined;
      const normalizedCodes =
        dto.codes !== undefined
          ? [
              ...new Set(
                dto.codes.map((c) => c.trim().toUpperCase()).filter(Boolean),
              ),
            ]
          : existing.codes.map((c) => c.code);

      if (nextType === 'CODE' && replaceCodes && normalizedCodes.length === 0) {
        throw new BadRequestException(
          'At least one discount code is required when type is CODE',
        );
      }

      if (nextType === 'CODE' && dto.codes !== undefined) {
        const conflicting = await this.discountRepository.findExistingCodes(
          normalizedCodes,
          id,
          tx,
        );
        if (conflicting.length > 0) {
          throw new ConflictException(
            `Discount code(s) already exist: ${conflicting.join(', ')}`,
          );
        }
      }

      const replaceRules =
        dto.method !== undefined ||
        dto.productRule !== undefined ||
        dto.orderRule !== undefined ||
        dto.buyXGetYRule !== undefined ||
        dto.freeShippingRule !== undefined;

      if (replaceRules) {
        this.validateMethodRule(nextMethod, {
          productRule:
            dto.productRule !== undefined
              ? dto.productRule
              : existing.productRule
                ? {
                    valueType: existing.productRule.valueType,
                    value: Number(existing.productRule.value),
                    targetMode: existing.productRule.targetMode,
                  }
                : null,
          orderRule:
            dto.orderRule !== undefined
              ? dto.orderRule
              : existing.orderRule
                ? {
                    valueType: existing.orderRule.valueType,
                    value: Number(existing.orderRule.value),
                    requirementType: existing.orderRule.requirementType,
                    minimumAmount:
                      existing.orderRule.minimumAmount != null
                        ? Number(existing.orderRule.minimumAmount)
                        : null,
                    minimumQuantity: existing.orderRule.minimumQuantity,
                  }
                : null,
          buyXGetYRule:
            dto.buyXGetYRule !== undefined
              ? dto.buyXGetYRule
              : existing.buyXGetYRule
                ? {
                    buyRequirement: existing.buyXGetYRule.buyRequirement,
                    buyQuantity: existing.buyXGetYRule.buyQuantity,
                    buyAmount:
                      existing.buyXGetYRule.buyAmount != null
                        ? Number(existing.buyXGetYRule.buyAmount)
                        : null,
                    buyTargetMode: existing.buyXGetYRule.buyTargetMode,
                    getQuantity: existing.buyXGetYRule.getQuantity,
                    getTargetMode: existing.buyXGetYRule.getTargetMode,
                    rewardType: existing.buyXGetYRule.rewardType,
                    rewardValue: Number(existing.buyXGetYRule.rewardValue),
                    maxUsesPerOrder: existing.buyXGetYRule.maxUsesPerOrder,
                  }
                : null,
          freeShippingRule:
            dto.freeShippingRule !== undefined
              ? dto.freeShippingRule
              : existing.freeShippingRule
                ? {
                    maximumShippingAmount:
                      existing.freeShippingRule.maximumShippingAmount != null
                        ? Number(
                            existing.freeShippingRule.maximumShippingAmount,
                          )
                        : null,
                  }
                : null,
        });
      }

      const replaceTargets = dto.targets !== undefined;
      if (replaceTargets && dto.targets?.length) {
        this.validateTargetShapes(dto.targets);
        const missing = await this.discountRepository.validateTargetReferences(
          dto.targets,
          tx,
        );
        if (
          missing.missingProductIds.length ||
          missing.missingVariantIds.length ||
          missing.missingCollectionIds.length
        ) {
          throw new BadRequestException('One or more target IDs do not exist');
        }
      }

      const updated = await this.discountRepository.updateDiscount(
        id,
        updateData,
        {
          codes: nextType === 'CODE' ? normalizedCodes : [],
          targets: dto.targets ?? [],
          productRule:
            nextMethod === 'PRODUCT'
              ? (dto.productRule ??
                (existing.productRule
                  ? {
                      valueType: existing.productRule.valueType,
                      value: Number(existing.productRule.value),
                      targetMode: existing.productRule.targetMode,
                    }
                  : null))
              : null,
          orderRule:
            nextMethod === 'ORDER'
              ? (dto.orderRule ??
                (existing.orderRule
                  ? {
                      valueType: existing.orderRule.valueType,
                      value: Number(existing.orderRule.value),
                      requirementType: existing.orderRule.requirementType,
                      minimumAmount:
                        existing.orderRule.minimumAmount != null
                          ? Number(existing.orderRule.minimumAmount)
                          : null,
                      minimumQuantity: existing.orderRule.minimumQuantity,
                    }
                  : null))
              : null,
          buyXGetYRule:
            nextMethod === 'BUY_X_GET_Y'
              ? (dto.buyXGetYRule ??
                (existing.buyXGetYRule
                  ? {
                      buyRequirement: existing.buyXGetYRule.buyRequirement,
                      buyQuantity: existing.buyXGetYRule.buyQuantity,
                      buyAmount:
                        existing.buyXGetYRule.buyAmount != null
                          ? Number(existing.buyXGetYRule.buyAmount)
                          : null,
                      buyTargetMode: existing.buyXGetYRule.buyTargetMode,
                      getQuantity: existing.buyXGetYRule.getQuantity,
                      getTargetMode: existing.buyXGetYRule.getTargetMode,
                      rewardType: existing.buyXGetYRule.rewardType,
                      rewardValue: Number(existing.buyXGetYRule.rewardValue),
                      maxUsesPerOrder: existing.buyXGetYRule.maxUsesPerOrder,
                    }
                  : null))
              : null,
          freeShippingRule:
            nextMethod === 'FREE_SHIPPING'
              ? (dto.freeShippingRule ??
                (existing.freeShippingRule
                  ? {
                      maximumShippingAmount:
                        existing.freeShippingRule.maximumShippingAmount != null
                          ? Number(
                              existing.freeShippingRule.maximumShippingAmount,
                            )
                          : null,
                    }
                  : null))
              : null,
          eligibility: dto.eligibility,
        },
        {
          replaceCodes,
          replaceTargets,
          replaceRules,
          replaceEligibility: dto.eligibility !== undefined,
        },
        tx,
      );

      if (!updated) {
        throw new NotFoundException(`Discount with ID '${id}' not found`);
      }

      return updated;
    });
  }

  async delete(id: string): Promise<{ id: string; message: string }> {
    const existing = await this.discountRepository.findDiscountById(id);
    if (!existing) {
      throw new NotFoundException(`Discount with ID '${id}' not found`);
    }

    await this.discountRepository.deleteDiscount(id);
    return {
      id,
      message: 'Discount deleted successfully',
    };
  }
}
