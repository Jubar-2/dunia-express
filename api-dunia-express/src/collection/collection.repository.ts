import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gt,
  gte,
  ilike,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  ne,
  not,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  collections,
  type Collection,
  type CollectionStatus,
} from '../database/schema/collections.schema.js';
import { collectionRules } from '../database/schema/collection-rules.schema.js';
import { conditions } from '../database/schema/conditions.schema.js';
import { collectionRuleReferences } from '../database/schema/collection-rule-references.schema.js';
import {
  conditionsAttributes,
  type ConditionsAttribute,
} from '../database/schema/conditions-attributes.schema.js';
import { conditionsAttributesOperator } from '../database/schema/conditions-attributes-operator.schema.js';
import {
  conditionsOperator,
  type ConditionsOperator,
} from '../database/schema/conditions-operator.schema.js';
import { products, type Product } from '../database/schema/products.schema.js';
import { productVariants } from '../database/schema/product-variants.schema.js';
import { price } from '../database/schema/price.schema.js';
import {
  productImages,
  type ProductImage,
} from '../database/schema/product-images.schema.js';
import { productVariantImage } from '../database/schema/product-variant-image.schema.js';
import { collectionProducts } from '../database/schema/collection-products.schema.js';
import { collectionProductSources, type CollectionProductSourceType } from '../database/schema/collection-product-sources.schema.js';
import { collectionVariants } from '../database/schema/collection-variants.schema.js';
import { productVariantAttributeValues } from '../database/schema/product-variant-attribute-values.schema.js';
import { variantAttributeValues } from '../database/schema/variant-attribute-values.schema.js';
import { variantAttributes } from '../database/schema/variant-attributes.schema.js';
import { inventory } from '../database/schema/inventory.schema.js';
import { setCategory } from '../database/schema/set-category.schema.js';
import { brands } from '../database/schema/brand.schema.js';
import { tag } from '../database/schema/tag.schema.js';
import { tagList } from '../database/schema/tag-list.schema.js';
import {
  CollectionMatchType,
  CreateCollectionRuleDto,
} from './dto/collectionRule.dto.js';
import { CollectionTargetType } from './dto/condition.dto.js';
import { CollectionQueryDto } from './dto/collection-query.dto.js';

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ConditionAttributeMetadata = ConditionsAttribute & {
  operators: ConditionsOperator[];
};

// Explicit whitelisted column mappings to prevent untrusted column access
const PRODUCT_COLUMNS: Record<string, any> = {
  title: products.title,
  slug: products.slug,
  status: products.status,
  producttype: products.productType,
  productType: products.productType,
  regularprice: price.regularPrice,
  regularPrice: price.regularPrice,
  price: price.regularPrice,
  offerprice: price.compareAtPrice,
  offerPrice: price.compareAtPrice,
  compareatprice: price.compareAtPrice,
  compareAtPrice: price.compareAtPrice,
  description: products.description,
  brandid: products.brandId,
  brandId: products.brandId,
  vendor: products.brandId,
  brand: products.brandId,
  tag: tagList.value,
  tags: tagList.value,
  metakeywords: products.metaKeywords,
  metaKeywords: products.metaKeywords,
  type: products.productType,
  createdat: products.createdAt,
  createdAt: products.createdAt,
  updatedat: products.updatedAt,
  updatedAt: products.updatedAt,
};

const VARIANT_COLUMNS: Record<string, any> = {
  sku: productVariants.sku,
  varianttitle: productVariants.sku,
  variantTitle: productVariants.sku,
  price: price.regularPrice,
  compareatprice: price.compareAtPrice,
  compareAtPrice: price.compareAtPrice,
  quantity: sql`0`,
  inventorystock: sql`0`,
  inventoryStock: sql`0`,
  weight: sql`0`,
};

const COLLECTION_COLUMNS: Record<string, any> = {
  collectionid: collectionProducts.collectionId,
  collectionId: collectionProducts.collectionId,
  id: collectionProducts.collectionId,
};

// Attributes that must be evaluated against the products table (and its relations)
// even when used inside a VARIANT collection rule.
const PRODUCT_LEVEL_VARIANT_ATTRIBUTES = new Set([
  'status',
  'title',
  'tag',
  'tags',
  'type',
  'producttype',
  'category',
]);

export interface PreviewVariantSummary {
  id: number;
  productId: number;
  sku: string | null;
  price: string | null;
  compareAtPrice: string | null;
  image: string | null;
  altText: string | null;
}

export type PreviewProduct = Product & {
  itemType?: 'PRODUCT';
  regularPrice: string | null;
  images: ProductImage[];
  variants: PreviewVariantSummary[];
};

export interface PreviewVariantItem {
  itemType: 'VARIANT';
  id: number;
  variantId: number;
  productId: number;
  title: string;
  productTitle: string;
  sku: string | null;
  status: string;
  regularPrice: string | null;
  price: string | null;
  compareAtPrice: string | null;
  image: string | null;
  altText: string | null;
  images: ProductImage[];
  variants: PreviewVariantSummary[];
}

export type PreviewItem = PreviewProduct | PreviewVariantItem;

export interface CollectionVariantDetail {
  id: number;
  variantId: number;
  productId: number;
  title: string;
  productTitle: string;
  sku: string | null;
  price: string | null;
  compareAtPrice: string | null;
  image: string | null;
  altText: string | null;
  sourceType: CollectionProductSourceType;
}

export interface ConditionDetail {
  id: number;
  ruleId: number;
  targetType: string;
  attributeId: number;
  operatorId: number;
  value: string;
  createdAt: Date;
  updatedAt: Date;
  attribute?: {
    id: number;
    attributeName: string;
    label: string;
  } | null;
  operator?: {
    id: number;
    operator: string;
    title: string;
    value: string;
  } | null;
}

export interface CollectionRuleReferenceDetail {
  id: number;
  ruleId: number;
  referencedCollectionId: string;
  referencedCollection?: {
    id: string;
    title: string;
    status: string;
  } | null;
}

export interface CollectionRuleDetail {
  id: number;
  collectionId: string;
  targetType: string;
  actionType: string;
  matchType: string;
  position: number;
  priority: number;
  createdAt: Date;
  updatedAt: Date;
  conditions: ConditionDetail[];
  references: CollectionRuleReferenceDetail[];
}

export interface CollectionDetail {
  id: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  status: string;
  totalProductNumber: number;
  createdAt: Date;
  updatedAt: Date;
  productIds: number[];
  products: Array<{
    id: number;
    productId: number;
    sources: CollectionProductSourceType[];
  }>;
  variantIds: number[];
  variants: CollectionVariantDetail[];
  rules: CollectionRuleDetail[];
}

const PRODUCT_SOURCE_PRIORITY: Record<CollectionProductSourceType, number> = {
  MANUAL: 3,
  CONDITION: 2,
  COLLECTION: 1,
};

/** Selects a single source using priority: MANUAL > CONDITION > COLLECTION. */
export function selectHighestPrioritySource(
  sources: Iterable<CollectionProductSourceType>,
): CollectionProductSourceType | null {
  let best: CollectionProductSourceType | null = null;
  for (const source of sources) {
    if (
      best === null ||
      PRODUCT_SOURCE_PRIORITY[source] > PRODUCT_SOURCE_PRIORITY[best]
    ) {
      best = source;
    }
  }
  return best;
}

/** Removes excluded automatic membership while preserving any manual origin. */
export function applyProductExcludePriority(
  sourcesByProduct: Map<number, Set<CollectionProductSourceType>>,
  excludedProductIds: Iterable<number>,
): void {
  for (const productId of excludedProductIds) {
    const sources = sourcesByProduct.get(productId);
    if (sources && !sources.has('MANUAL')) sourcesByProduct.delete(productId);
  }
}

@Injectable()
export class CollectionRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  // -------------------------------------------------------------
  // CRUD Operations
  // -------------------------------------------------------------

  private async deleteCollectionRelatedData(
    tx: DrizzleDB,
    collectionId: string,
  ): Promise<void> {
    const existingProducts = await tx
      .select({ id: collectionProducts.id })
      .from(collectionProducts)
      .where(eq(collectionProducts.collectionId, collectionId));
    const existingCollectionProductIds = existingProducts.map((row) => row.id);
    if (existingCollectionProductIds.length > 0) {
      await tx
        .delete(collectionProductSources)
        .where(
          inArray(
            collectionProductSources.collectionProductId,
            existingCollectionProductIds,
          ),
        );
    }

    await tx
      .delete(collectionProducts)
      .where(eq(collectionProducts.collectionId, collectionId));

    await tx
      .delete(collectionVariants)
      .where(eq(collectionVariants.collectionId, collectionId));

    const existingRules = await tx
      .select({ id: collectionRules.id })
      .from(collectionRules)
      .where(eq(collectionRules.collectionId, collectionId));
    const existingRuleIds = existingRules.map((row) => row.id);
    if (existingRuleIds.length > 0) {
      await tx
        .delete(collectionRuleReferences)
        .where(inArray(collectionRuleReferences.ruleId, existingRuleIds));
      await tx
        .delete(conditions)
        .where(inArray(conditions.ruleId, existingRuleIds));
    }

    await tx
      .delete(collectionRules)
      .where(eq(collectionRules.collectionId, collectionId));
  }

  private async insertCollectionRelatedData(
    tx: DrizzleDB,
    collectionId: string,
    rulesData: CreateCollectionRuleDto[] | undefined,
    membership: {
      manualProductIds: number[];
      manualVariantIds?: number[];
      collectionIds: string[];
      excludedCollectionIds?: string[];
      productIncludeClauses: SQL[];
      productExcludeClauses: SQL[];
      variantIncludeClauses: SQL[];
    },
  ): Promise<void> {
    if (rulesData && rulesData.length > 0) {
      for (const rule of rulesData) {
        const [createdRule] = await tx
          .insert(collectionRules)
          .values({
            collectionId,
            targetType: rule.targetType,
            actionType: rule.actionType,
            matchType: rule.matchType,
            position: rule.priority ?? 0,
          })
          .returning();

        if (rule.conditions && rule.conditions.length > 0) {
          const conditionValues = rule.conditions.map((c) => ({
            ruleId: createdRule.id,
            targetType: rule.targetType,
            attributeId: c.attributeId,
            operatorId: c.operatorId,
            value: c.value,
          }));

          await tx.insert(conditions).values(conditionValues);
        }
      }
    }

    const manualIds = [...new Set(membership.manualProductIds)];
    const manualVariantIds = [...new Set(membership.manualVariantIds ?? [])];
    const referenceIds = [...new Set(membership.collectionIds)];
    const excludedCollectionIds = [
      ...new Set(membership.excludedCollectionIds ?? []),
    ];
    const legacyReferenceIds = (rulesData ?? [])
      .filter(
        (rule) =>
          rule.targetType === CollectionTargetType.COLLECTION &&
          rule.actionType !== 'EXCLUDE',
      )
      .flatMap((rule) => rule.conditions ?? [])
      .map((condition) => condition.value);
    const allReferenceIds = [...new Set([...referenceIds, ...legacyReferenceIds])];
    for (const id of manualIds) {
      if (!Number.isSafeInteger(id) || id < 1) throw new BadRequestException(`Invalid product ID: '${id}'`);
    }
    for (const id of manualVariantIds) {
      if (!Number.isSafeInteger(id) || id < 1) throw new BadRequestException(`Invalid variant ID: '${id}'`);
    }
    for (const id of [...allReferenceIds, ...excludedCollectionIds]) {
      if (!UUID_REGEX.test(id)) throw new BadRequestException(`Invalid collection reference ID: '${id}'`);
    }
    if (manualIds.length) {
      const found = await tx
        .select({ id: products.id })
        .from(products)
        .where(inArray(products.id, manualIds));
      if (found.length !== manualIds.length) {
        const foundIds = new Set(found.map((row) => row.id));
        throw new BadRequestException(
          `Invalid product reference(s): ${manualIds.filter((id) => !foundIds.has(id)).join(', ')}`,
        );
      }
    }
    if (manualVariantIds.length) {
      const foundVariants = await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(inArray(productVariants.id, manualVariantIds));
      if (foundVariants.length !== manualVariantIds.length) {
        const foundIds = new Set(foundVariants.map((row) => row.id));
        throw new BadRequestException(
          `Invalid variant reference(s): ${manualVariantIds.filter((id) => !foundIds.has(id)).join(', ')}`,
        );
      }
    }

    const sourceByProduct = new Map<number, Set<CollectionProductSourceType>>();
    const addSource = (id: number, source: CollectionProductSourceType) => {
      const sources = sourceByProduct.get(id) ?? new Set<CollectionProductSourceType>();
      sources.add(source);
      sourceByProduct.set(id, sources);
    };
    for (const id of manualIds) addSource(id, 'MANUAL');

    if (membership.productIncludeClauses.length) {
      const rows = await tx
        .select({ id: products.id })
        .from(products)
        .where(or(...membership.productIncludeClauses));
      for (const row of rows) addSource(row.id, 'CONDITION');
    }
    let nextPosition = rulesData?.length ?? 0;
    if (allReferenceIds.length) {
      const referenced = await tx
        .select({ id: collections.id })
        .from(collections)
        .where(inArray(collections.id, allReferenceIds));
      if (referenced.length !== allReferenceIds.length) {
        const foundIds = new Set(referenced.map((row) => row.id));
        throw new BadRequestException(
          `Invalid collection reference(s): ${allReferenceIds.filter((id) => !foundIds.has(id)).join(', ')}`,
        );
      }
      const sourceRule = await tx
        .insert(collectionRules)
        .values({
          collectionId,
          targetType: CollectionTargetType.COLLECTION,
          actionType: 'INCLUDE',
          matchType: 'ANY',
          position: nextPosition++,
        })
        .returning();
      await tx
        .insert(collectionRuleReferences)
        .values(
          allReferenceIds.map((referencedCollectionId) => ({
            ruleId: sourceRule[0].id,
            referencedCollectionId,
          })),
        )
        .onConflictDoNothing();
      const referencedProducts = await tx
        .select({ productId: collectionProducts.productId })
        .from(collectionProducts)
        .where(inArray(collectionProducts.collectionId, allReferenceIds));
      for (const row of referencedProducts) addSource(row.productId, 'COLLECTION');
    }

    const excludedCollectionProductIds = new Set<number>();
    const excludedCollectionVariantIds = new Set<number>();
    if (excludedCollectionIds.length) {
      const referencedExcluded = await tx
        .select({ id: collections.id })
        .from(collections)
        .where(inArray(collections.id, excludedCollectionIds));
      if (referencedExcluded.length !== excludedCollectionIds.length) {
        const foundIds = new Set(referencedExcluded.map((row) => row.id));
        throw new BadRequestException(
          `Invalid excluded collection reference(s): ${excludedCollectionIds.filter((id) => !foundIds.has(id)).join(', ')}`,
        );
      }
      const excludeSourceRule = await tx
        .insert(collectionRules)
        .values({
          collectionId,
          targetType: CollectionTargetType.COLLECTION,
          actionType: 'EXCLUDE',
          matchType: 'ANY',
          position: nextPosition++,
        })
        .returning();
      await tx
        .insert(collectionRuleReferences)
        .values(
          excludedCollectionIds.map((referencedCollectionId) => ({
            ruleId: excludeSourceRule[0].id,
            referencedCollectionId,
          })),
        )
        .onConflictDoNothing();
      const excludedCollectionProducts = await tx
        .select({ productId: collectionProducts.productId })
        .from(collectionProducts)
        .where(inArray(collectionProducts.collectionId, excludedCollectionIds));
      for (const row of excludedCollectionProducts) {
        excludedCollectionProductIds.add(row.productId);
      }
      applyProductExcludePriority(
        sourceByProduct,
        excludedCollectionProductIds,
      );
      const excludedCollectionVariants = await tx
        .select({ variantId: collectionVariants.variantId })
        .from(collectionVariants)
        .where(inArray(collectionVariants.collectionId, excludedCollectionIds));
      for (const row of excludedCollectionVariants) {
        excludedCollectionVariantIds.add(row.variantId);
      }
    }

    const automaticIds = [...sourceByProduct.entries()]
      .filter(([, sourceTypes]) => !sourceTypes.has('MANUAL'))
      .map(([id]) => id);
    if (automaticIds.length && membership.productExcludeClauses.length) {
      const excluded = await tx
        .select({ id: products.id })
        .from(products)
        .where(
          and(
            inArray(products.id, automaticIds),
            or(...membership.productExcludeClauses),
          ),
        );
      applyProductExcludePriority(sourceByProduct, excluded.map((row) => row.id));
    }

    const productIds = [...sourceByProduct.keys()];
    if (productIds.length) {
      const inserted = await tx
        .insert(collectionProducts)
        .values(productIds.map((productId) => ({ collectionId, productId })))
        .onConflictDoNothing()
        .returning({
          id: collectionProducts.id,
          productId: collectionProducts.productId,
        });
      const existing =
        inserted.length === productIds.length
          ? inserted
          : await tx
              .select({
                id: collectionProducts.id,
                productId: collectionProducts.productId,
              })
              .from(collectionProducts)
              .where(eq(collectionProducts.collectionId, collectionId));
      const collectionProductIdByProductId = new Map(
        existing.map((row) => [row.productId, row.id]),
      );
      const sourceRows = productIds.flatMap((productId) => {
        const selectedSource = selectHighestPrioritySource(
          sourceByProduct.get(productId) ?? [],
        );
        if (!selectedSource) return [];
        return [
          {
            collectionProductId: collectionProductIdByProductId.get(productId)!,
            sourceType: selectedSource,
          },
        ];
      });
      if (sourceRows.length) {
        await tx.insert(collectionProductSources).values(sourceRows);
      }
    }

    const sourceByVariant = new Map<number, CollectionProductSourceType>();
    for (const variantId of manualVariantIds) {
      sourceByVariant.set(variantId, 'MANUAL');
    }
    if (membership.variantIncludeClauses.length) {
      const variantFilters: SQL[] = [or(...membership.variantIncludeClauses)!];
      if (membership.productExcludeClauses.length) {
        variantFilters.push(not(or(...membership.productExcludeClauses)!));
      }
      const matchedVariants = await tx
        .select({
          id: productVariants.id,
          productId: productVariants.productId,
        })
        .from(productVariants)
        .innerJoin(products, eq(productVariants.productId, products.id))
        .leftJoin(price, eq(productVariants.priceId, price.id))
        .where(and(...variantFilters));

      for (const row of matchedVariants) {
        if (
          excludedCollectionVariantIds.has(row.id) ||
          excludedCollectionProductIds.has(row.productId)
        ) {
          continue;
        }
        // Preserve MANUAL priority over automatic CONDITION membership
        if (!sourceByVariant.has(row.id)) {
          sourceByVariant.set(row.id, 'CONDITION');
        }
      }
    }

    const variantIds = [...sourceByVariant.keys()];
    if (variantIds.length) {
      await tx
        .insert(collectionVariants)
        .values(
          variantIds.map((variantId) => ({
            collectionId,
            variantId,
            sourceType: sourceByVariant.get(variantId)!,
          })),
        )
        .onConflictDoNothing();
    }

    await tx
      .update(collections)
      .set({ totalProductNumber: productIds.length + variantIds.length })
      .where(eq(collections.id, collectionId));
  }

  /**
   * Create a collection with its rules and conditions in a single transaction.
   */
  async createCollection(
    collectionData: {
      title: string;
      description?: string | null;
      thumbnail?: string | null;
      status?: CollectionStatus;
    },
    rulesData?: CreateCollectionRuleDto[],
    membership: {
      manualProductIds: number[];
      manualVariantIds?: number[];
      collectionIds: string[];
      excludedCollectionIds?: string[];
      productIncludeClauses: SQL[];
      productExcludeClauses: SQL[];
      variantIncludeClauses: SQL[];
    } = { manualProductIds: [], manualVariantIds: [], collectionIds: [], excludedCollectionIds: [], productIncludeClauses: [], productExcludeClauses: [], variantIncludeClauses: [] },
  ): Promise<CollectionDetail> {
    console.log('Creating collection with data:', collectionData, 'rules:', rulesData, 'membership:', membership);
    return this.db.transaction(async (tx) => {
      const [createdCollection] = await tx
        .insert(collections)
        .values({
          title: collectionData.title.trim(),
          description: collectionData.description?.trim() ?? null,
          thumbnail: collectionData.thumbnail?.trim() ?? null,
          status: collectionData.status ?? 'DRAFT',
        })
        .returning();

      await this.insertCollectionRelatedData(
        tx,
        createdCollection.id,
        rulesData,
        membership,
      );

      const fullDetail = await this.findCollectionById(
        createdCollection.id,
        tx,
      );
      return fullDetail!;
    });
  }

  /**
   * List collections with pagination, search, and status filtering.
   */
  async findAllCollections(
    query?: CollectionQueryDto,
    tx?: DrizzleDB,
  ): Promise<{
    items: Collection[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const client = tx ?? this.db;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query?.limit) || 10));
    const offset = (page - 1) * limit;

    const conditionsList: SQL[] = [];

    if (query?.status) {
      conditionsList.push(eq(collections.status, query.status));
    }

    if (query?.search && query.search.trim()) {
      const term = `%${query.search.trim()}%`;
      conditionsList.push(
        or(
          ilike(collections.title, term),
          ilike(collections.description, term),
        )!,
      );
    }

    const whereClause =
      conditionsList.length > 0 ? and(...conditionsList) : undefined;

    const [countResult] = await client
      .select({ total: count() })
      .from(collections)
      .where(whereClause);

    const total = Number(countResult?.total || 0);
    const totalPages = Math.ceil(total / limit) || 1;

    const items = await client
      .select()
      .from(collections)
      .where(whereClause)
      .orderBy(desc(collections.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find single collection by ID including all rules, conditions, and references.
   * Uses batch queries to avoid N+1 database queries.
   */
  async findCollectionById(
    id: string,
    tx?: DrizzleDB,
  ): Promise<CollectionDetail | null> {
    const client = tx ?? this.db;

    const [col] = await client
      .select()
      .from(collections)
      .where(eq(collections.id, id))
      .limit(1);

    if (!col) return null;

    const collectionProductRows = await client
      .select({ id: collectionProducts.id, productId: collectionProducts.productId })
      .from(collectionProducts)
      .where(eq(collectionProducts.collectionId, id));
    const productIds = collectionProductRows.map((row) => row.productId);
    const sourceRows = collectionProductRows.length
      ? await client.select({ collectionProductId: collectionProductSources.collectionProductId, sourceType: collectionProductSources.sourceType })
          .from(collectionProductSources)
          .where(inArray(collectionProductSources.collectionProductId, collectionProductRows.map((row) => row.id)))
      : [];
    const sourcesByProductRowId = new Map<number, CollectionProductSourceType[]>();
    for (const row of sourceRows) {
      const sources = sourcesByProductRowId.get(row.collectionProductId) ?? [];
      sources.push(row.sourceType);
      sourcesByProductRowId.set(row.collectionProductId, sources);
    }
    const productDetails = collectionProductRows.map((row) => ({
      id: row.id,
      productId: row.productId,
      sources: sourcesByProductRowId.get(row.id) ?? [],
    }));

    const rawCollectionVariants = await client
      .select({
        id: collectionVariants.id,
        variantId: collectionVariants.variantId,
        productId: productVariants.productId,
        productTitle: products.title,
        productStatus: products.status,
        sku: productVariants.sku,
        regularPrice: price.regularPrice,
        compareAtPrice: price.compareAtPrice,
        image: productVariantImage.image,
        altText: productVariantImage.altText,
        sourceType: collectionVariants.sourceType,
      })
      .from(collectionVariants)
      .innerJoin(
        productVariants,
        eq(collectionVariants.variantId, productVariants.id),
      )
      .innerJoin(products, eq(productVariants.productId, products.id))
      .leftJoin(price, eq(productVariants.priceId, price.id))
      .leftJoin(
        productVariantImage,
        eq(productVariantImage.variantId, productVariants.id),
      )
      .where(eq(collectionVariants.collectionId, id));
    const enrichedVariants = rawCollectionVariants.length
      ? await this.enrichVariantRows(client, rawCollectionVariants)
      : [];
    const variantDetails: CollectionVariantDetail[] = rawCollectionVariants.map(
      (row, index) => ({
        id: row.id,
        variantId: row.variantId,
        productId: row.productId,
        title: enrichedVariants[index].title,
        productTitle: row.productTitle,
        sku: row.sku,
        price: row.regularPrice ?? null,
        compareAtPrice: row.compareAtPrice ?? null,
        image: enrichedVariants[index].image,
        altText: enrichedVariants[index].altText,
        sourceType: row.sourceType,
      }),
    );
    const variantIds = variantDetails.map((row) => row.variantId);

    // Fetch rules for this collection, ordered by position (priority) ascending
    const rules = await client
      .select()
      .from(collectionRules)
      .where(eq(collectionRules.collectionId, id))
      .orderBy(asc(collectionRules.position));

    if (rules.length === 0) {
      return {
        ...col,
        productIds,
        products: productDetails,
        variantIds,
        variants: variantDetails,
        rules: [],
      };
    }

    const ruleIds = rules.map((r) => r.id);

    // Batch fetch conditions for all rules
    const rawConditions = await client
      .select({
        id: conditions.id,
        ruleId: conditions.ruleId,
        targetType: conditions.targetType,
        attributeId: conditions.attributeId,
        operatorId: conditions.operatorId,
        value: conditions.value,
        createdAt: conditions.createdAt,
        updatedAt: conditions.updatedAt,
        attributeIdJoined: conditionsAttributes.id,
        attributeName: conditionsAttributes.attributeName,
        attributeLabel: conditionsAttributes.label,
        operatorIdJoined: conditionsOperator.id,
        operatorCode: conditionsOperator.operator,
        operatorTitle: conditionsOperator.title,
        operatorValue: conditionsOperator.value,
      })
      .from(conditions)
      .leftJoin(
        conditionsAttributes,
        eq(conditions.attributeId, conditionsAttributes.id),
      )
      .leftJoin(
        conditionsOperator,
        eq(conditions.operatorId, conditionsOperator.id),
      )
      .where(inArray(conditions.ruleId, ruleIds));

    // Batch fetch references for all rules
    const rawReferences = await client
      .select({
        id: collectionRuleReferences.id,
        ruleId: collectionRuleReferences.ruleId,
        referencedCollectionId: collectionRuleReferences.referencedCollectionId,
        refTitle: collections.title,
        refStatus: collections.status,
      })
      .from(collectionRuleReferences)
      .leftJoin(
        collections,
        eq(collectionRuleReferences.referencedCollectionId, collections.id),
      )
      .where(inArray(collectionRuleReferences.ruleId, ruleIds));

    // Group conditions by ruleId
    const conditionsByRuleId = new Map<number, ConditionDetail[]>();
    for (const c of rawConditions) {
      const list = conditionsByRuleId.get(c.ruleId) || [];
      list.push({
        id: c.id,
        ruleId: c.ruleId,
        targetType: c.targetType,
        attributeId: c.attributeId,
        operatorId: c.operatorId,
        value: c.value,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        attribute: c.attributeIdJoined
          ? {
              id: c.attributeIdJoined,
              attributeName: c.attributeName!,
              label: c.attributeLabel!,
            }
          : null,
        operator: c.operatorIdJoined
          ? {
              id: c.operatorIdJoined,
              operator: c.operatorCode!,
              title: c.operatorTitle!,
              value: c.operatorValue!,
            }
          : null,
      });
      conditionsByRuleId.set(c.ruleId, list);
    }

    // Group references by ruleId
    const referencesByRuleId = new Map<
      number,
      CollectionRuleReferenceDetail[]
    >();
    for (const r of rawReferences) {
      const list = referencesByRuleId.get(r.ruleId) || [];
      list.push({
        id: r.id,
        ruleId: r.ruleId,
        referencedCollectionId: r.referencedCollectionId,
        referencedCollection: r.refTitle
          ? {
              id: r.referencedCollectionId,
              title: r.refTitle,
              status: r.refStatus!,
            }
          : null,
      });
      referencesByRuleId.set(r.ruleId, list);
    }

    const detailedRules: CollectionRuleDetail[] = rules.map((r) => ({
      id: r.id,
      collectionId: r.collectionId,
      targetType: r.targetType,
      actionType: r.actionType,
      matchType: r.matchType,
      position: r.position,
      priority: r.position,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      conditions: conditionsByRuleId.get(r.id) || [],
      references: referencesByRuleId.get(r.id) || [],
    }));

    return {
      ...col,
      productIds,
      products: productDetails,
      variantIds,
      variants: variantDetails,
      rules: detailedRules,
    };
  }

  /**
   * Update collection and replace all related records in a single transaction.
   */
  async updateCollection(
    id: string,
    updateData: {
      title?: string;
      description?: string | null;
      thumbnail?: string | null;
      status?: CollectionStatus;
      metaTitle?: string | null;
      metaDescription?: string | null;
      metaKeywords?: string | null;
    },
    rulesData?: CreateCollectionRuleDto[],
    membership: {
      manualProductIds: number[];
      manualVariantIds?: number[];
      collectionIds: string[];
      excludedCollectionIds?: string[];
      productIncludeClauses: SQL[];
      productExcludeClauses: SQL[];
      variantIncludeClauses: SQL[];
    } = { manualProductIds: [], manualVariantIds: [], collectionIds: [], excludedCollectionIds: [], productIncludeClauses: [], productExcludeClauses: [], variantIncludeClauses: [] },
  ): Promise<CollectionDetail | null> {
    return this.db.transaction(async (tx) => {
      // 1. Check existence
      const [existing] = await tx
        .select({ id: collections.id })
        .from(collections)
        .where(eq(collections.id, id))
        .limit(1);

      if (!existing) {
        return null;
      }

      // 2. Update main collection fields (preserving collection ID)
      const fieldsToUpdate: Record<string, any> = {};
      if (updateData.title !== undefined)
        fieldsToUpdate.title = updateData.title.trim();
      if (updateData.description !== undefined)
        fieldsToUpdate.description = updateData.description?.trim() ?? null;
      if (updateData.thumbnail !== undefined)
        fieldsToUpdate.thumbnail = updateData.thumbnail?.trim() ?? null;
      if (updateData.status !== undefined)
        fieldsToUpdate.status = updateData.status;
      if (updateData.metaTitle !== undefined)
        fieldsToUpdate.metaTitle = updateData.metaTitle?.trim() ?? null;
      if (updateData.metaDescription !== undefined)
        fieldsToUpdate.metaDescription = updateData.metaDescription?.trim() ?? null;
      if (updateData.metaKeywords !== undefined)
        fieldsToUpdate.metaKeywords = updateData.metaKeywords?.trim() ?? null;

      if (Object.keys(fieldsToUpdate).length > 0) {
        await tx
          .update(collections)
          .set(fieldsToUpdate)
          .where(eq(collections.id, id));
      }

      // 3. Delete all previous related data in FK-safe order
      await this.deleteCollectionRelatedData(tx, id);

      // 4. Insert all newly submitted related data & recalculate totalProductNumber
      await this.insertCollectionRelatedData(tx, id, rulesData, membership);

      return this.findCollectionById(id, tx);
    });
  }

  /**
   * Delete a collection by ID.
   * Foreign key cascading safely removes collection_rules, conditions,
   * collection_rule_references, and collection_products without touching products.
   */
  async deleteCollection(id: string, tx?: DrizzleDB): Promise<boolean> {
    const client = tx ?? this.db;
    const result = await client
      .delete(collections)
      .where(eq(collections.id, id))
      .returning({ id: collections.id });

    return result.length > 0;
  }

  // -------------------------------------------------------------
  // Dynamic Query & Preview Operations
  // -------------------------------------------------------------

  /**
   * Fetch all condition attributes from the database.
   */
  async findAllAttributes(): Promise<ConditionsAttribute[]> {
    return this.db.select().from(conditionsAttributes);
  }

  /**
   * Fetch all condition operators from the database.
   */
  async findAllOperators(): Promise<ConditionsOperator[]> {
    return this.db.select().from(conditionsOperator);
  }

  /** Fetches only attributes that have an explicitly seeded operator mapping. */
  async findConditionMetadata(): Promise<ConditionAttributeMetadata[]> {
    const [attributes, operators, mappings] = await Promise.all([
      this.db.select().from(conditionsAttributes),
      this.db.select().from(conditionsOperator),
      this.db.select().from(conditionsAttributesOperator),
    ]);
    const operatorsById = new Map(operators.map((operator) => [operator.id, operator]));
    const mappedOperators = new Map<number, ConditionsOperator[]>();

    for (const mapping of mappings) {
      const operator = operatorsById.get(mapping.conditionsOperatorId);
      if (!operator) continue;
      const associated = mappedOperators.get(mapping.conditionsAttributesId) ?? [];
      associated.push(operator);
      mappedOperators.set(mapping.conditionsAttributesId, associated);
    }

    return attributes.flatMap((attribute) => {
      const associated = mappedOperators.get(attribute.id);
      return associated?.length ? [{ ...attribute, operators: associated }] : [];
    });
  }

  /**
   * Fetch product column by whitelisted attribute name.
   */
  getProductColumn(attributeName: string): any {
    const key = this.normalizeKey(attributeName);
    const col = PRODUCT_COLUMNS[key];
    if (!col) {
      throw new BadRequestException(
        `Unsupported or unknown product attribute: ${attributeName}`,
      );
    }
    return col;
  }

  /**
   * Fetch variant column by whitelisted attribute name.
   */
  getVariantColumn(attributeName: string): any {
    const key = this.normalizeKey(attributeName);
    const col = VARIANT_COLUMNS[key];
    if (!col) {
      throw new BadRequestException(
        `Unsupported or unknown variant attribute: ${attributeName}`,
      );
    }
    return col;
  }

  /**
   * Fetch collection column by whitelisted attribute name.
   */
  getCollectionColumn(attributeName?: string): any {
    if (!attributeName) {
      return collectionProducts.collectionId;
    }
    const key = this.normalizeKey(attributeName);
    const col = COLLECTION_COLUMNS[key];
    if (!col) {
      return collectionProducts.collectionId;
    }
    return col;
  }

  /**
   * Applies dynamic operators to a Drizzle column.
   */
  applyOperator(column: any, operatorCode: string, value: any): SQL {
    const op = this.normalizeOperator(operatorCode);

    switch (op) {
      case 'EQUALS':
        return eq(column, value);
      case 'NOT_EQUALS':
        return ne(column, value);
      case 'GREATER_THAN':
        return gt(column, value);
      case 'GREATER_THAN_OR_EQUAL':
        return gte(column, value);
      case 'LESS_THAN':
        return lt(column, value);
      case 'LESS_THAN_OR_EQUAL':
        return lte(column, value);
      case 'CONTAINS':
        return ilike(column, `%${value}%`);
      case 'DOES_NOT_CONTAIN':
        return not(ilike(column, `%${value}%`));
      case 'STARTS_WITH':
        return ilike(column, `${value}%`);
      case 'ENDS_WITH':
        return ilike(column, `%${value}`);
      case 'IS_SET':
        return isNotNull(column);
      case 'IS_NOT_SET':
        return isNull(column);
      case 'IN':
        return inArray(column, Array.isArray(value) ? value : [value]);
      default:
        throw new BadRequestException(`Unsupported operator: ${operatorCode}`);
    }
  }

  /**
   * Compile a product-level condition against the products table and its related tables.
   */
  private compileProductCondition(
    attributeName: string,
    operatorCode: string,
    value: any,
  ): SQL {
    const normKey = this.normalizeKey(attributeName);

    if (normKey === 'price' || normKey === 'compareatprice') {
      const priceColumn =
        normKey === 'price' ? price.regularPrice : price.compareAtPrice;
      return exists(
        this.db
          .select({ id: productVariants.id })
          .from(productVariants)
          .innerJoin(price, eq(productVariants.priceId, price.id))
          .where(
            and(
              eq(productVariants.productId, products.id),
              this.applyOperator(priceColumn, operatorCode, value),
            ),
          ),
      );
    }

    if (normKey === 'inventorystock') {
      return exists(
        this.db
          .select({ id: inventory.id })
          .from(inventory)
          .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
          .where(
            and(
              eq(productVariants.productId, products.id),
              this.applyOperator(inventory.available, operatorCode, value),
            ),
          ),
      );
    }

    // Handle category relationship via set_category
    if (normKey === 'category') {
      return exists(
        this.db
          .select({ id: setCategory.id })
          .from(setCategory)
          .where(
            and(
              eq(setCategory.productId, products.id),
              this.applyOperator(setCategory.categoryId, operatorCode, value),
            ),
          ),
      );
    }

    if (normKey === 'tag' || normKey === 'tags') {
      const parsedTagId =
        typeof value === 'number' && Number.isSafeInteger(value) && value > 0
          ? value
          : typeof value === 'string' && /^[1-9]\d*$/.test(value.trim())
            ? Number(value.trim())
            : NaN;
      const isTagId = Number.isSafeInteger(parsedTagId);
      return exists(
        this.db
          .select({ id: tag.id })
          .from(tag)
          .innerJoin(tagList, eq(tag.tagListId, tagList.id))
          .where(
            and(
              eq(tag.productId, products.id),
              this.applyOperator(
                isTagId ? tag.tagListId : tagList.value,
                operatorCode,
                isTagId ? parsedTagId : value,
              ),
            ),
          ),
      );
    }

    // Handle vendor string filtering via brands table when value is not a UUID
    if (
      (normKey === 'vendor' || normKey === 'brand') &&
      !UUID_REGEX.test(String(value))
    ) {
      return exists(
        this.db
          .select({ id: brands.id })
          .from(brands)
          .where(
            and(
              eq(brands.id, products.brandId),
              this.applyOperator(brands.name, operatorCode, value),
            ),
          ),
      );
    }

    const column = this.getProductColumn(attributeName);
    return this.applyOperator(column, operatorCode, value);
  }

  /**
   * Compile a single condition into an SQL expression.
   * Handles PRODUCT directly, and VARIANT / COLLECTION using EXISTS subqueries to prevent duplicate Products.
   */
  compileCondition(
    targetType: CollectionTargetType,
    attributeName: string,
    operatorCode: string,
    value: any,
  ): SQL {
    switch (targetType) {
      case CollectionTargetType.PRODUCT: {
        return this.compileProductCondition(attributeName, operatorCode, value);
      }

      case CollectionTargetType.VARIANT: {
        const normKey = this.normalizeKey(attributeName);

        if (PRODUCT_LEVEL_VARIANT_ATTRIBUTES.has(normKey)) {
          const hasVariant = exists(
            this.db
              .select({ id: productVariants.id })
              .from(productVariants)
              .where(eq(productVariants.productId, products.id)),
          );
          const productCondition = this.compileProductCondition(
            attributeName,
            operatorCode,
            value,
          );
          return and(hasVariant, productCondition)!;
        }

        const variantColumn = this.getVariantColumn(attributeName);
        return exists(
          this.db
            .select({ id: productVariants.id })
            .from(productVariants)
            .innerJoin(price, eq(productVariants.priceId, price.id))
            .where(
              and(
                eq(productVariants.productId, products.id),
                this.applyOperator(variantColumn, operatorCode, value),
              ),
            ),
        );
      }

      case CollectionTargetType.COLLECTION: {
        const collectionColumn = this.getCollectionColumn(attributeName);
        return exists(
          this.db
            .select({ id: collectionProducts.id })
            .from(collectionProducts)
            .where(
              and(
                eq(collectionProducts.productId, products.id),
                this.applyOperator(collectionColumn, operatorCode, value),
              ),
            ),
        );
      }

      default:
        throw new BadRequestException(`Unsupported target type: ${targetType}`);
    }
  }

  /**
   * Combines condition SQL expressions according to matchType (ALL vs ANY).
   */
  combineConditions(
    matchType: CollectionMatchType,
    conditions: SQL[],
  ): SQL | undefined {
    if (conditions.length === 0) return undefined;
    return matchType === CollectionMatchType.ALL
      ? and(...conditions)
      : or(...conditions);
  }

  /**
   * Builds the final preview WHERE clause:
   * (Any matching INCLUDE rule) AND (NOT Any matching EXCLUDE rule)
   */
  buildPreviewConditions(
    includeClauses: SQL[],
    excludeClauses: SQL[],
  ): SQL | undefined {
    if (includeClauses.length === 0) {
      return undefined;
    }

    const finalConditions: SQL[] = [or(...includeClauses)!];

    if (excludeClauses.length > 0) {
      finalConditions.push(not(or(...excludeClauses)!));
    }

    return and(...finalConditions);
  }

  /**
   * Executes the preview query for products matching the given condition(s).
   */
  async findPreviewProducts(
    conditions?: SQL | SQL[],
    limit = 50,
  ): Promise<Product[]> {
    if (!conditions) {
      return [];
    }

    const whereClause = Array.isArray(conditions)
      ? conditions.length > 0
        ? and(...conditions)
        : undefined
      : conditions;

    if (!whereClause) {
      return [];
    }

    return this.db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(desc(products.createdAt))
      .limit(limit);
  }

  /**
   * Attaches product images (prioritizing thumbnail) and variant selling prices
   * to preview products using batch queries.
   */
  private async attachPreviewDetails(
    matchedProducts: Product[],
  ): Promise<PreviewProduct[]> {
    if (matchedProducts.length === 0) {
      return [];
    }

    const productIds = matchedProducts.map((item) => item.id);

    const [allImages, allVariants] = await Promise.all([
      this.db
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(desc(productImages.isThumbnail), asc(productImages.position)),
      this.db
        .select({
          id: productVariants.id,
          productId: productVariants.productId,
          sku: productVariants.sku,
          regularPrice: price.regularPrice,
          compareAtPrice: price.compareAtPrice,
          image: productVariantImage.image,
          altText: productVariantImage.altText,
        })
        .from(productVariants)
        .leftJoin(price, eq(productVariants.priceId, price.id))
        .leftJoin(
          productVariantImage,
          eq(productVariantImage.variantId, productVariants.id),
        )
        .where(inArray(productVariants.productId, productIds)),
    ]);

    const imagesByProductId = new Map<number, ProductImage[]>();
    for (const img of allImages) {
      const list = imagesByProductId.get(img.productId) ?? [];
      list.push(img);
      imagesByProductId.set(img.productId, list);
    }

    const variantsByProductId = new Map<number, PreviewVariantSummary[]>();
    for (const row of allVariants) {
      const list = variantsByProductId.get(row.productId) ?? [];
      list.push({
        id: row.id,
        productId: row.productId,
        sku: row.sku,
        price: row.regularPrice ?? null,
        compareAtPrice: row.compareAtPrice ?? null,
        image: row.image ?? null,
        altText: row.altText ?? null,
      });
      variantsByProductId.set(row.productId, list);
    }

    return matchedProducts.map((item) => {
      const itemVariants = variantsByProductId.get(item.id) ?? [];
      const itemImages = imagesByProductId.get(item.id) ?? [];
      const firstSellingPrice =
        itemVariants.find((variant) => variant.price !== null)?.price ?? null;

      return {
        ...item,
        regularPrice: firstSellingPrice,
        images: itemImages,
        variants: itemVariants,
      };
    });
  }

  /**
   * Compile a VARIANT condition directly against a `product_variants` query row
   * (with `products` inner-joined and `price` left-joined).
   * Product-level attributes (Status, Title, Tag, Type, Category) evaluate against
   * the associated Product while returning matching Variants only.
   */
  compileVariantRowCondition(
    attributeName: string,
    operatorCode: string,
    value: any,
  ): SQL {
    const normKey = this.normalizeKey(attributeName);

    if (normKey === 'status') {
      return this.applyOperator(products.status, operatorCode, value);
    }

    if (normKey === 'title') {
      return this.applyOperator(products.title, operatorCode, value);
    }

    if (normKey === 'type' || normKey === 'producttype') {
      return this.applyOperator(products.productType, operatorCode, value);
    }

    if (normKey === 'category') {
      return exists(
        this.db
          .select({ id: setCategory.id })
          .from(setCategory)
          .where(
            and(
              eq(setCategory.productId, productVariants.productId),
              this.applyOperator(setCategory.categoryId, operatorCode, value),
            ),
          ),
      );
    }

    if (normKey === 'tag' || normKey === 'tags') {
      const parsedTagId =
        typeof value === 'number' && Number.isSafeInteger(value) && value > 0
          ? value
          : typeof value === 'string' && /^[1-9]\d*$/.test(value.trim())
            ? Number(value.trim())
            : NaN;
      const isTagId = Number.isSafeInteger(parsedTagId);
      return exists(
        this.db
          .select({ id: tag.id })
          .from(tag)
          .innerJoin(tagList, eq(tag.tagListId, tagList.id))
          .where(
            and(
              eq(tag.productId, productVariants.productId),
              this.applyOperator(
                isTagId ? tag.tagListId : tagList.value,
                operatorCode,
                isTagId ? parsedTagId : value,
              ),
            ),
          ),
      );
    }

    if (normKey === 'inventorystock') {
      return exists(
        this.db
          .select({ id: inventory.id })
          .from(inventory)
          .where(
            and(
              eq(inventory.variantId, productVariants.id),
              this.applyOperator(inventory.available, operatorCode, value),
            ),
          ),
      );
    }

    if (normKey === 'varianttitle') {
      const op = this.normalizeOperator(operatorCode);
      if (
        op === 'NOT_EQUALS' ||
        op === 'DOES_NOT_CONTAIN' ||
        op === 'IS_NOT_SET'
      ) {
        const positiveOp =
          op === 'NOT_EQUALS'
            ? 'EQUALS'
            : op === 'DOES_NOT_CONTAIN'
              ? 'CONTAINS'
              : 'IS_SET';
        const attrMatches = exists(
          this.db
            .select({ id: productVariantAttributeValues.id })
            .from(productVariantAttributeValues)
            .innerJoin(
              variantAttributeValues,
              eq(
                productVariantAttributeValues.attributeValueId,
                variantAttributeValues.id,
              ),
            )
            .where(
              and(
                eq(
                  productVariantAttributeValues.productVariantId,
                  productVariants.id,
                ),
                this.applyOperator(
                  variantAttributeValues.value,
                  positiveOp,
                  value,
                ),
              ),
            ),
        );
        return and(
          this.applyOperator(productVariants.sku, operatorCode, value),
          not(attrMatches),
        )!;
      }

      const attrMatches = exists(
        this.db
          .select({ id: productVariantAttributeValues.id })
          .from(productVariantAttributeValues)
          .innerJoin(
            variantAttributeValues,
            eq(
              productVariantAttributeValues.attributeValueId,
              variantAttributeValues.id,
            ),
          )
          .where(
            and(
              eq(
                productVariantAttributeValues.productVariantId,
                productVariants.id,
              ),
              this.applyOperator(
                variantAttributeValues.value,
                operatorCode,
                value,
              ),
            ),
          ),
      );
      return or(
        this.applyOperator(productVariants.sku, operatorCode, value),
        attrMatches,
      )!;
    }

    const variantColumn = this.getVariantColumn(attributeName);
    return this.applyOperator(variantColumn, operatorCode, value);
  }

  /**
   * Batch-enriches variant rows with derived display titles (from variant
   * attribute values, falling back to SKU then product title) and images
   * (preferring variant image, falling back to product thumbnail / first image).
   */
  private async enrichVariantRows(
    client: DrizzleDB,
    rows: Array<{
      variantId: number;
      productId: number;
      productTitle: string;
      productStatus: string;
      sku: string | null;
      regularPrice: string | null;
      compareAtPrice: string | null;
      image: string | null;
      altText: string | null;
    }>,
  ): Promise<PreviewVariantItem[]> {
    if (rows.length === 0) return [];

    const variantIds = [...new Set(rows.map((row) => row.variantId))];
    const productIds = [...new Set(rows.map((row) => row.productId))];

    const [attrRows, productImageRows] = await Promise.all([
      client
        .select({
          variantId: productVariantAttributeValues.productVariantId,
          attributeName: variantAttributes.name,
          value: variantAttributeValues.value,
        })
        .from(productVariantAttributeValues)
        .innerJoin(
          variantAttributeValues,
          eq(
            productVariantAttributeValues.attributeValueId,
            variantAttributeValues.id,
          ),
        )
        .innerJoin(
          variantAttributes,
          eq(variantAttributeValues.attributeId, variantAttributes.id),
        )
        .where(
          inArray(productVariantAttributeValues.productVariantId, variantIds),
        )
        .orderBy(asc(variantAttributes.name), asc(variantAttributeValues.value)),
      client
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(desc(productImages.isThumbnail), asc(productImages.position)),
    ]);

    const attrValuesByVariantId = new Map<number, string[]>();
    for (const row of attrRows) {
      const list = attrValuesByVariantId.get(row.variantId) ?? [];
      if (row.value && row.value.trim()) {
        list.push(row.value.trim());
      }
      attrValuesByVariantId.set(row.variantId, list);
    }

    const imagesByProductId = new Map<number, ProductImage[]>();
    for (const img of productImageRows) {
      const list = imagesByProductId.get(img.productId) ?? [];
      list.push(img);
      imagesByProductId.set(img.productId, list);
    }

    return rows.map((row) => {
      const attrValues = attrValuesByVariantId.get(row.variantId) ?? [];
      const title =
        attrValues.length > 0
          ? attrValues.join(' / ')
          : row.sku?.trim() || row.productTitle;
      const productImgs = imagesByProductId.get(row.productId) ?? [];
      const fallbackImage = productImgs[0]?.url ?? null;
      const resolvedImage = row.image ?? fallbackImage;
      const resolvedAlt =
        row.altText ?? productImgs[0]?.altText ?? `${row.productTitle} - ${title}`;

      const itemImages: ProductImage[] = resolvedImage
        ? [
            {
              id: row.variantId,
              productId: row.productId,
              url: resolvedImage,
              altText: resolvedAlt,
              isThumbnail: true,
              position: 0,
              createdAt: productImgs[0]?.createdAt ?? new Date(0),
            } as ProductImage,
          ]
        : [];

      const sellingPrice = row.regularPrice ?? null;

      return {
        itemType: 'VARIANT',
        id: row.variantId,
        variantId: row.variantId,
        productId: row.productId,
        title,
        productTitle: row.productTitle,
        sku: row.sku,
        status: row.productStatus,
        regularPrice: sellingPrice,
        price: sellingPrice,
        compareAtPrice: row.compareAtPrice ?? null,
        image: resolvedImage,
        altText: resolvedAlt,
        images: itemImages,
        variants: [
          {
            id: row.variantId,
            productId: row.productId,
            sku: row.sku,
            price: sellingPrice,
            compareAtPrice: row.compareAtPrice ?? null,
            image: resolvedImage,
            altText: resolvedAlt,
          },
        ],
      };
    });
  }

  /**
   * Executes the preview query for variants matching variantIncludeClauses
   * (excluding any whose parent product matches excludeClauses), deduplicated by variant ID.
   */
  async findPreviewVariants(
    variantIncludeClauses: SQL[],
    excludeClauses: SQL[] = [],
    limit = 50,
  ): Promise<PreviewVariantItem[]> {
    if (variantIncludeClauses.length === 0) {
      return [];
    }

    const filters: SQL[] = [or(...variantIncludeClauses)!];
    if (excludeClauses.length > 0) {
      filters.push(not(or(...excludeClauses)!));
    }

    const rawRows = await this.db
      .select({
        variantId: productVariants.id,
        productId: productVariants.productId,
        productTitle: products.title,
        productStatus: products.status,
        sku: productVariants.sku,
        regularPrice: price.regularPrice,
        compareAtPrice: price.compareAtPrice,
        image: productVariantImage.image,
        altText: productVariantImage.altText,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .leftJoin(price, eq(productVariants.priceId, price.id))
      .leftJoin(
        productVariantImage,
        eq(productVariantImage.variantId, productVariants.id),
      )
      .where(and(...filters))
      .orderBy(desc(products.createdAt), asc(productVariants.id))
      .limit(limit);

    const uniqueRows: typeof rawRows = [];
    const seenVariantIds = new Set<number>();
    for (const row of rawRows) {
      if (seenVariantIds.has(row.variantId)) continue;
      seenVariantIds.add(row.variantId);
      uniqueRows.push(row);
    }

    return this.enrichVariantRows(this.db, uniqueRows);
  }

  /**
   * Combines building conditions and executing the preview query.
   * When variantIncludeClauses are provided, returns matching Variant items
   * without adding their parent Products as product-level items.
   */
  async executePreview(
    includeClauses: SQL[],
    excludeClauses: SQL[],
    limit = 50,
    variantIncludeClauses: SQL[] = [],
  ): Promise<PreviewItem[]> {
    const [matchedProducts, matchedVariants] = await Promise.all([
      (async (): Promise<PreviewProduct[]> => {
        if (includeClauses.length === 0) return [];
        const whereClause = this.buildPreviewConditions(
          includeClauses,
          excludeClauses,
        );
        if (!whereClause) return [];
        const productsList = await this.findPreviewProducts(whereClause, limit);
        const detailed = await this.attachPreviewDetails(productsList);
        return detailed.map((item) => ({ ...item, itemType: 'PRODUCT' as const }));
      })(),
      variantIncludeClauses.length > 0
        ? this.findPreviewVariants(variantIncludeClauses, excludeClauses, limit)
        : Promise.resolve([]),
    ]);

    return [...matchedProducts, ...matchedVariants];
  }

  /**
   * Normalizes operator code/symbol to standardized uppercase name.
   */
  normalizeOperator(rawOp: string): string {
    const op = rawOp.trim().toUpperCase();
    switch (op) {
      case '=':
      case '==':
      case 'EQUALS':
      case 'EQ':
        return 'EQUALS';
      case '!=':
      case '<>':
      case 'NOT_EQUALS':
      case 'NEQ':
      case 'NE':
        return 'NOT_EQUALS';
      case '>':
      case 'GREATER_THAN':
      case 'GT':
        return 'GREATER_THAN';
      case '>=':
      case 'GREATER_THAN_OR_EQUAL':
      case 'GTE':
        return 'GREATER_THAN_OR_EQUAL';
      case '<':
      case 'LESS_THAN':
      case 'LT':
        return 'LESS_THAN';
      case '<=':
      case 'LESS_THAN_OR_EQUAL':
      case 'LTE':
        return 'LESS_THAN_OR_EQUAL';
      case 'CONTAINS':
      case 'LIKE':
      case 'ILIKE':
        return 'CONTAINS';
      case 'DOESN\'T CONTAIN':
      case 'DOES NOT CONTAIN':
      case 'DOES_NOT_CONTAIN':
        return 'DOES_NOT_CONTAIN';
      case 'STARTS_WITH':
      case 'BEGINS_WITH':
        return 'STARTS_WITH';
      case 'ENDS_WITH':
        return 'ENDS_WITH';
      case 'IS SET':
      case 'IS_SET':
        return 'IS_SET';
      case 'IS NOT SET':
      case 'IS_NOT_SET':
        return 'IS_NOT_SET';
      case 'IN':
        return 'IN';
      default:
        return op;
    }
  }

  normalizeKey(key: string): string {
    return key.toLowerCase().replace(/[\s_]/g, '');
  }

  async preview() {}

  async findConditionsOperator(
    attributeId: number,
    operatorId: number,
  ): Promise<{ attribute: any; operator: any }> {
    const [[attribute], [operator]] = await Promise.all([
      this.db
        .select()
        .from(conditionsAttributes)
        .where(eq(conditionsAttributes.id, attributeId))
        .limit(1),
      this.db
        .select()
        .from(conditionsOperator)
        .where(eq(conditionsOperator.id, operatorId))
        .limit(1),
    ]);

    return { attribute: attribute ?? null, operator: operator ?? null };
  }

  async fiendConditionsOperator(attributeId: number, operatorId: number) {
    return this.findConditionsOperator(attributeId, operatorId);
  }
}
