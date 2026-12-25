import { Inject, Injectable } from '@nestjs/common';
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  ne,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  collections,
  discountBuyXGetYRules,
  discountCodes,
  discountEligibility,
  discountEligibleCustomers,
  discountEligibleSegments,
  discountFreeShippingRules,
  discountOrderRules,
  discountProductRules,
  discountRedemptions,
  discounts,
  discountTargets,
  products,
  productVariants,
  type Discount,
  type NewDiscount,
} from '../database/schema/index.js';
import type {
  DiscountBuyXGetYRuleDto,
  DiscountEligibilityDto,
  DiscountFreeShippingRuleDto,
  DiscountOrderRuleDto,
  DiscountProductRuleDto,
  DiscountTargetDto,
  QueryDiscountDto,
} from './dto/create-discount.dto.js';

export interface DiscountRelatedWritePayload {
  codes?: string[];
  targets?: DiscountTargetDto[];
  productRule?: DiscountProductRuleDto | null;
  orderRule?: DiscountOrderRuleDto | null;
  buyXGetYRule?: DiscountBuyXGetYRuleDto | null;
  freeShippingRule?: DiscountFreeShippingRuleDto | null;
  eligibility?: DiscountEligibilityDto | null;
}

export interface DiscountDetail extends Discount {
  codes: Array<{ id: string; discountId: string; code: string; createdAt: Date }>;
  targets: Array<{
    id: string;
    discountId: string;
    targetGroup: string;
    productId: string | null;
    variantId: string | null;
    collectionId: string | null;
  }>;
  productRule: typeof discountProductRules.$inferSelect | null;
  orderRule: typeof discountOrderRules.$inferSelect | null;
  buyXGetYRule: typeof discountBuyXGetYRules.$inferSelect | null;
  freeShippingRule: typeof discountFreeShippingRules.$inferSelect | null;
  eligibility: {
    id: string;
    discountId: string;
    eligibilityType: string;
    customerIds: string[];
    segmentIds: string[];
  } | null;
  usedCount: number;
}

export interface PaginatedDiscountsResult {
  items: DiscountDetail[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class DiscountRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async runInTransaction<T>(
    callback: (tx: DrizzleDB) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(callback);
  }

  private buildWhereClause(query?: QueryDiscountDto): SQL | undefined {
    const conditions: SQL[] = [];

    if (query?.status) {
      conditions.push(eq(discounts.status, query.status));
    }
    if (query?.type) {
      conditions.push(eq(discounts.type, query.type));
    }
    if (query?.method) {
      conditions.push(eq(discounts.method, query.method));
    }
    if (query?.search && query.search.trim()) {
      const term = `%${query.search.trim()}%`;
      const matchingCode = exists(
        this.db
          .select({ id: discountCodes.id })
          .from(discountCodes)
          .where(
            and(
              eq(discountCodes.discountId, discounts.id),
              ilike(discountCodes.code, term),
            ),
          ),
      );
      conditions.push(or(ilike(discounts.title, term), matchingCode)!);
    }

    return conditions.length > 0 ? and(...conditions) : undefined;
  }

  private buildOrderBy(query?: QueryDiscountDto) {
    const direction = query?.sortOrder === 'asc' ? asc : desc;
    switch (query?.sortBy) {
      case 'title':
        return [direction(discounts.title), asc(discounts.id)];
      case 'status':
        return [direction(discounts.status), desc(discounts.createdAt)];
      case 'startsAt':
        return [direction(discounts.startsAt), desc(discounts.createdAt)];
      case 'endsAt':
        return [direction(discounts.endsAt), desc(discounts.createdAt)];
      case 'updatedAt':
        return [direction(discounts.updatedAt), asc(discounts.id)];
      case 'createdAt':
      default:
        return [direction(discounts.createdAt), asc(discounts.id)];
    }
  }

  private async attachDetails(
    rows: Discount[],
    client: DrizzleDB,
  ): Promise<DiscountDetail[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);

    const [
      codeRows,
      targetRows,
      productRuleRows,
      orderRuleRows,
      bxgyRuleRows,
      freeShippingRows,
      eligibilityRows,
      redemptionCounts,
    ] = await Promise.all([
      client
        .select()
        .from(discountCodes)
        .where(inArray(discountCodes.discountId, ids))
        .orderBy(asc(discountCodes.createdAt)),
      client
        .select()
        .from(discountTargets)
        .where(inArray(discountTargets.discountId, ids)),
      client
        .select()
        .from(discountProductRules)
        .where(inArray(discountProductRules.discountId, ids)),
      client
        .select()
        .from(discountOrderRules)
        .where(inArray(discountOrderRules.discountId, ids)),
      client
        .select()
        .from(discountBuyXGetYRules)
        .where(inArray(discountBuyXGetYRules.discountId, ids)),
      client
        .select()
        .from(discountFreeShippingRules)
        .where(inArray(discountFreeShippingRules.discountId, ids)),
      client
        .select()
        .from(discountEligibility)
        .where(inArray(discountEligibility.discountId, ids)),
      client
        .select({
          discountId: discountRedemptions.discountId,
          total: count(),
        })
        .from(discountRedemptions)
        .where(
          and(
            inArray(discountRedemptions.discountId, ids),
            ne(discountRedemptions.status, 'CANCELLED'),
          ),
        )
        .groupBy(discountRedemptions.discountId),
    ]);

    const eligibilityIds = eligibilityRows.map((row) => row.id);
    const [customerRows, segmentRows] = eligibilityIds.length
      ? await Promise.all([
          client
            .select()
            .from(discountEligibleCustomers)
            .where(inArray(discountEligibleCustomers.eligibilityId, eligibilityIds)),
          client
            .select()
            .from(discountEligibleSegments)
            .where(inArray(discountEligibleSegments.eligibilityId, eligibilityIds)),
        ])
      : [[], []];

    const codesByDiscount = new Map<string, typeof codeRows>();
    for (const row of codeRows) {
      const list = codesByDiscount.get(row.discountId) ?? [];
      list.push(row);
      codesByDiscount.set(row.discountId, list);
    }

    const targetsByDiscount = new Map<string, typeof targetRows>();
    for (const row of targetRows) {
      const list = targetsByDiscount.get(row.discountId) ?? [];
      list.push(row);
      targetsByDiscount.set(row.discountId, list);
    }

    const productRuleByDiscount = new Map(
      productRuleRows.map((row) => [row.discountId, row]),
    );
    const orderRuleByDiscount = new Map(
      orderRuleRows.map((row) => [row.discountId, row]),
    );
    const bxgyByDiscount = new Map(
      bxgyRuleRows.map((row) => [row.discountId, row]),
    );
    const freeShipByDiscount = new Map(
      freeShippingRows.map((row) => [row.discountId, row]),
    );

    const customersByEligibility = new Map<string, string[]>();
    for (const row of customerRows) {
      const list = customersByEligibility.get(row.eligibilityId) ?? [];
      list.push(row.customerId);
      customersByEligibility.set(row.eligibilityId, list);
    }

    const segmentsByEligibility = new Map<string, string[]>();
    for (const row of segmentRows) {
      const list = segmentsByEligibility.get(row.eligibilityId) ?? [];
      list.push(row.segmentId);
      segmentsByEligibility.set(row.eligibilityId, list);
    }

    const eligibilityByDiscount = new Map<
      string,
      DiscountDetail['eligibility']
    >();
    for (const row of eligibilityRows) {
      eligibilityByDiscount.set(row.discountId, {
        id: row.id,
        discountId: row.discountId,
        eligibilityType: row.eligibilityType,
        customerIds: customersByEligibility.get(row.id) ?? [],
        segmentIds: segmentsByEligibility.get(row.id) ?? [],
      });
    }

    const usedCountByDiscount = new Map<string, number>();
    for (const row of redemptionCounts) {
      usedCountByDiscount.set(row.discountId, Number(row.total) || 0);
    }

    return rows.map((row) => ({
      ...row,
      codes: codesByDiscount.get(row.id) ?? [],
      targets: targetsByDiscount.get(row.id) ?? [],
      productRule: productRuleByDiscount.get(row.id) ?? null,
      orderRule: orderRuleByDiscount.get(row.id) ?? null,
      buyXGetYRule: bxgyByDiscount.get(row.id) ?? null,
      freeShippingRule: freeShipByDiscount.get(row.id) ?? null,
      eligibility: eligibilityByDiscount.get(row.id) ?? null,
      usedCount: usedCountByDiscount.get(row.id) ?? 0,
    }));
  }

  async findAllDiscounts(
    query?: QueryDiscountDto,
    tx?: DrizzleDB,
  ): Promise<PaginatedDiscountsResult> {
    const client = tx ?? this.db;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query?.limit) || 10));
    const offset = (page - 1) * limit;
    const whereClause = this.buildWhereClause(query);

    const [countResult] = await client
      .select({ total: count() })
      .from(discounts)
      .where(whereClause);
    const total = Number(countResult?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const rows = await client
      .select()
      .from(discounts)
      .where(whereClause)
      .orderBy(...this.buildOrderBy(query))
      .limit(limit)
      .offset(offset);

    const items = await this.attachDetails(rows, client);
    return {
      items,
      meta: { total, page, limit, totalPages },
    };
  }

  async findDiscountById(
    id: string,
    tx?: DrizzleDB,
  ): Promise<DiscountDetail | null> {
    const client = tx ?? this.db;
    const [row] = await client
      .select()
      .from(discounts)
      .where(eq(discounts.id, id))
      .limit(1);
    if (!row) return null;
    const [detailed] = await this.attachDetails([row], client);
    return detailed ?? null;
  }

  async findExistingCodes(
    codes: string[],
    excludeDiscountId?: string,
    tx?: DrizzleDB,
  ): Promise<string[]> {
    const client = tx ?? this.db;
    const normalized = [
      ...new Set(codes.map((c) => c.trim().toUpperCase()).filter(Boolean)),
    ];
    if (normalized.length === 0) return [];

    const conditions: SQL[] = [
      inArray(sql`UPPER(TRIM(${discountCodes.code}))`, normalized),
    ];
    if (excludeDiscountId) {
      conditions.push(ne(discountCodes.discountId, excludeDiscountId));
    }

    const rows = await client
      .select({ code: discountCodes.code })
      .from(discountCodes)
      .where(and(...conditions));

    return rows.map((row) => row.code);
  }

  async validateTargetReferences(
    targets: DiscountTargetDto[],
    tx?: DrizzleDB,
  ): Promise<{
    missingProductIds: string[];
    missingVariantIds: string[];
    missingCollectionIds: string[];
  }> {
    const client = tx ?? this.db;
    const productIds = [
      ...new Set(
        targets
          .filter((t) => t.targetGroup === 'PRODUCT' && t.productId)
          .map((t) => t.productId!),
      ),
    ];
    const variantIds = [
      ...new Set(
        targets
          .filter((t) => t.targetGroup === 'VARIANT' && t.variantId)
          .map((t) => t.variantId!),
      ),
    ];
    const collectionIds = [
      ...new Set(
        targets
          .filter((t) => t.targetGroup === 'COLLECTION' && t.collectionId)
          .map((t) => t.collectionId!),
      ),
    ];

    const [foundProducts, foundVariants, foundCollections] = await Promise.all([
      productIds.length
        ? client
            .select({ id: products.id })
            .from(products)
            .where(inArray(products.id, productIds))
        : Promise.resolve([]),
      variantIds.length
        ? client
            .select({ id: productVariants.id })
            .from(productVariants)
            .where(inArray(productVariants.id, variantIds))
        : Promise.resolve([]),
      collectionIds.length
        ? client
            .select({ id: collections.id })
            .from(collections)
            .where(inArray(collections.id, collectionIds))
        : Promise.resolve([]),
    ]);

    const foundProductSet = new Set(foundProducts.map((r) => r.id));
    const foundVariantSet = new Set(foundVariants.map((r) => r.id));
    const foundCollectionSet = new Set(foundCollections.map((r) => r.id));

    return {
      missingProductIds: productIds.filter((id) => !foundProductSet.has(id)),
      missingVariantIds: variantIds.filter((id) => !foundVariantSet.has(id)),
      missingCollectionIds: collectionIds.filter(
        (id) => !foundCollectionSet.has(id),
      ),
    };
  }

  private async insertRelatedRecords(
    discountId: string,
    related: DiscountRelatedWritePayload,
    tx: DrizzleDB,
  ): Promise<void> {
    if (related.codes && related.codes.length > 0) {
      const uniqueCodes = [
        ...new Set(
          related.codes.map((c) => c.trim().toUpperCase()).filter(Boolean),
        ),
      ];
      if (uniqueCodes.length > 0) {
        await tx
          .insert(discountCodes)
          .values(uniqueCodes.map((code) => ({ discountId, code })));
      }
    }

    if (related.targets && related.targets.length > 0) {
      await tx.insert(discountTargets).values(
        related.targets.map((target) => ({
          discountId,
          targetGroup: target.targetGroup,
          productId: target.targetGroup === 'PRODUCT' ? (target.productId ?? null) : null,
          variantId: target.targetGroup === 'VARIANT' ? (target.variantId ?? null) : null,
          collectionId:
            target.targetGroup === 'COLLECTION'
              ? (target.collectionId ?? null)
              : null,
        })),
      );
    }

    if (related.productRule) {
      await tx.insert(discountProductRules).values({
        discountId,
        valueType: related.productRule.valueType,
        value: String(related.productRule.value),
        targetMode: related.productRule.targetMode,
      });
    }

    if (related.orderRule) {
      await tx.insert(discountOrderRules).values({
        discountId,
        valueType: related.orderRule.valueType,
        value: String(related.orderRule.value),
        requirementType: related.orderRule.requirementType,
        minimumAmount:
          related.orderRule.minimumAmount != null
            ? String(related.orderRule.minimumAmount)
            : null,
        minimumQuantity: related.orderRule.minimumQuantity ?? null,
      });
    }

    if (related.buyXGetYRule) {
      await tx.insert(discountBuyXGetYRules).values({
        discountId,
        buyRequirement: related.buyXGetYRule.buyRequirement,
        buyQuantity: related.buyXGetYRule.buyQuantity ?? null,
        buyAmount:
          related.buyXGetYRule.buyAmount != null
            ? String(related.buyXGetYRule.buyAmount)
            : null,
        buyTargetMode: related.buyXGetYRule.buyTargetMode,
        getQuantity: related.buyXGetYRule.getQuantity,
        getTargetMode: related.buyXGetYRule.getTargetMode,
        rewardType: related.buyXGetYRule.rewardType,
        rewardValue: String(related.buyXGetYRule.rewardValue),
        maxUsesPerOrder: related.buyXGetYRule.maxUsesPerOrder ?? null,
      });
    }

    if (related.freeShippingRule) {
      await tx.insert(discountFreeShippingRules).values({
        discountId,
        maximumShippingAmount:
          related.freeShippingRule.maximumShippingAmount != null
            ? String(related.freeShippingRule.maximumShippingAmount)
            : null,
      });
    }

    if (related.eligibility) {
      const [eligibilityRow] = await tx
        .insert(discountEligibility)
        .values({
          discountId,
          eligibilityType: related.eligibility.eligibilityType,
        })
        .returning({ id: discountEligibility.id });

      if (
        related.eligibility.eligibilityType === 'CUSTOMERS' &&
        related.eligibility.customerIds?.length
      ) {
        const uniqueCustomerIds = [...new Set(related.eligibility.customerIds)];
        await tx.insert(discountEligibleCustomers).values(
          uniqueCustomerIds.map((customerId) => ({
            eligibilityId: eligibilityRow.id,
            customerId,
          })),
        );
      }

      if (
        related.eligibility.eligibilityType === 'SEGMENTS' &&
        related.eligibility.segmentIds?.length
      ) {
        const uniqueSegmentIds = [...new Set(related.eligibility.segmentIds)];
        await tx.insert(discountEligibleSegments).values(
          uniqueSegmentIds.map((segmentId) => ({
            eligibilityId: eligibilityRow.id,
            segmentId,
          })),
        );
      }
    }
  }

  async createDiscount(
    data: NewDiscount,
    related: DiscountRelatedWritePayload,
    tx?: DrizzleDB,
  ): Promise<DiscountDetail> {
    const run = async (client: DrizzleDB) => {
      const [created] = await client.insert(discounts).values(data).returning();
      await this.insertRelatedRecords(created.id, related, client);
      const [detailed] = await this.attachDetails([created], client);
      return detailed;
    };

    if (tx) return run(tx);
    return this.db.transaction(run);
  }

  async updateDiscount(
    id: string,
    data: Partial<NewDiscount>,
    related: DiscountRelatedWritePayload,
    options: {
      replaceCodes?: boolean;
      replaceTargets?: boolean;
      replaceRules?: boolean;
      replaceEligibility?: boolean;
    },
    tx?: DrizzleDB,
  ): Promise<DiscountDetail | null> {
    const run = async (client: DrizzleDB) => {
      let updatedRow: Discount | undefined;
      if (Object.keys(data).length > 0) {
        const [row] = await client
          .update(discounts)
          .set(data)
          .where(eq(discounts.id, id))
          .returning();
        updatedRow = row;
      } else {
        const [row] = await client
          .select()
          .from(discounts)
          .where(eq(discounts.id, id))
          .limit(1);
        updatedRow = row;
      }

      if (!updatedRow) return null;

      if (options.replaceCodes) {
        await client
          .delete(discountCodes)
          .where(eq(discountCodes.discountId, id));
      }
      if (options.replaceTargets) {
        await client
          .delete(discountTargets)
          .where(eq(discountTargets.discountId, id));
      }
      if (options.replaceRules) {
        await Promise.all([
          client
            .delete(discountProductRules)
            .where(eq(discountProductRules.discountId, id)),
          client
            .delete(discountOrderRules)
            .where(eq(discountOrderRules.discountId, id)),
          client
            .delete(discountBuyXGetYRules)
            .where(eq(discountBuyXGetYRules.discountId, id)),
          client
            .delete(discountFreeShippingRules)
            .where(eq(discountFreeShippingRules.discountId, id)),
        ]);
      }
      if (options.replaceEligibility) {
        await client
          .delete(discountEligibility)
          .where(eq(discountEligibility.discountId, id));
      }

      await this.insertRelatedRecords(
        id,
        {
          codes: options.replaceCodes ? related.codes : undefined,
          targets: options.replaceTargets ? related.targets : undefined,
          productRule: options.replaceRules ? related.productRule : undefined,
          orderRule: options.replaceRules ? related.orderRule : undefined,
          buyXGetYRule: options.replaceRules ? related.buyXGetYRule : undefined,
          freeShippingRule: options.replaceRules
            ? related.freeShippingRule
            : undefined,
          eligibility: options.replaceEligibility
            ? related.eligibility
            : undefined,
        },
        client,
      );

      const [detailed] = await this.attachDetails([updatedRow], client);
      return detailed ?? null;
    };

    if (tx) return run(tx);
    return this.db.transaction(run);
  }

  async deleteDiscount(id: string, tx?: DrizzleDB): Promise<boolean> {
    const client = tx ?? this.db;
    const result = await client
      .delete(discounts)
      .where(eq(discounts.id, id))
      .returning({ id: discounts.id });
    return result.length > 0;
  }
}
