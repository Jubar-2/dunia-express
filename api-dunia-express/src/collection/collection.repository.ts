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
  lt,
  lte,
  ne,
  not,
  or,
  type SQL,
} from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  collections,
  type Collection,
} from '../database/schema/collections.schema.js';
import { collectionRules } from '../database/schema/collection-rules.schema.js';
import { conditions } from '../database/schema/conditions.schema.js';
import { collectionRuleReferences } from '../database/schema/collection-rule-references.schema.js';
import {
  conditionsAttributes,
  type ConditionsAttribute,
} from '../database/schema/conditions-attributes.schema.js';
import {
  conditionsOperator,
  type ConditionsOperator,
} from '../database/schema/conditions-operator.schema.js';
import { products, type Product } from '../database/schema/products.schema.js';
import { productVariants } from '../database/schema/product-variants.schema.js';
import { price } from '../database/schema/price.schema.js';
import { collectionProducts } from '../database/schema/collection-products.schema.js';
import { setCategory } from '../database/schema/set-category.schema.js';
import { brands } from '../database/schema/brand.schema.js';
import {
  CollectionMatchType,
  CreateCollectionRuleDto,
} from './dto/collectionRule.dto.js';
import { CollectionTargetType } from './dto/condition.dto.js';
import { CollectionQueryDto } from './dto/collection-query.dto.js';

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Explicit whitelisted column mappings to prevent untrusted column access
const PRODUCT_COLUMNS: Record<string, any> = {
  title: products.title,
  slug: products.slug,
  status: products.status,
  producttype: products.productType,
  productType: products.productType,
  regularprice: products.regularPrice,
  regularPrice: products.regularPrice,
  price: products.regularPrice,
  offerprice: products.offerPrice,
  offerPrice: products.offerPrice,
  description: products.description,
  brandid: products.brandId,
  brandId: products.brandId,
  vendor: products.brandId,
  brand: products.brandId,
  tag: products.metaKeywords,
  tags: products.metaKeywords,
  metakeywords: products.metaKeywords,
  metaKeywords: products.metaKeywords,
  type: products.slug,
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
  compareatprice: productVariants.compareAtPrice,
  compareAtPrice: productVariants.compareAtPrice,
  quantity: productVariants.quantity,
  inventorystock: productVariants.quantity,
  inventoryStock: productVariants.quantity,
  weight: productVariants.quantity,
};

const COLLECTION_COLUMNS: Record<string, any> = {
  collectionid: collectionProducts.collectionId,
  collectionId: collectionProducts.collectionId,
  id: collectionProducts.collectionId,
};

export interface ConditionDetail {
  id: string;
  ruleId: string;
  targetType: string;
  attributeId: string;
  operatorId: string;
  value: string;
  createdAt: Date;
  updatedAt: Date;
  attribute?: {
    id: string;
    attributeName: string;
    label: string;
  } | null;
  operator?: {
    id: string;
    operator: string;
    title: string;
    value: string;
  } | null;
}

export interface CollectionRuleReferenceDetail {
  id: string;
  ruleId: string;
  referencedCollectionId: string;
  referencedCollection?: {
    id: string;
    title: string;
    status: string;
  } | null;
}

export interface CollectionRuleDetail {
  id: string;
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
  rules: CollectionRuleDetail[];
}

@Injectable()
export class CollectionRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  // -------------------------------------------------------------
  // CRUD Operations
  // -------------------------------------------------------------

  /**
   * Create a collection with its rules and conditions in a single transaction.
   */
  async createCollection(
    collectionData: {
      title: string;
      description?: string | null;
      thumbnail?: string | null;
      status?: string;
    },
    rulesData?: CreateCollectionRuleDto[],
  ): Promise<CollectionDetail> {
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

      if (rulesData && rulesData.length > 0) {
        for (const rule of rulesData) {
          const [createdRule] = await tx
            .insert(collectionRules)
            .values({
              collectionId: createdCollection.id,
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

            // If rule targets COLLECTION, record reference
            if (rule.targetType === CollectionTargetType.COLLECTION) {
              for (const c of rule.conditions) {
                if (UUID_REGEX.test(c.value)) {
                  const [refCol] = await tx
                    .select({ id: collections.id })
                    .from(collections)
                    .where(eq(collections.id, c.value))
                    .limit(1);

                  if (refCol) {
                    await tx
                      .insert(collectionRuleReferences)
                      .values({
                        ruleId: createdRule.id,
                        referencedCollectionId: refCol.id,
                      })
                      .onConflictDoNothing();
                  }
                }
              }
            }
          }
        }
      }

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

    if (query?.status && query.status.trim()) {
      conditionsList.push(eq(collections.status, query.status.trim()));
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

    // Fetch rules for this collection, ordered by position (priority) ascending
    const rules = await client
      .select()
      .from(collectionRules)
      .where(eq(collectionRules.collectionId, id))
      .orderBy(asc(collectionRules.position));

    if (rules.length === 0) {
      return {
        ...col,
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
    const conditionsByRuleId = new Map<string, ConditionDetail[]>();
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
      string,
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
      rules: detailedRules,
    };
  }

  /**
   * Update collection and optionally replace its rules in a transaction.
   */
  async updateCollection(
    id: string,
    updateData: {
      title?: string;
      description?: string | null;
      thumbnail?: string | null;
      status?: string;
    },
    rulesData?: CreateCollectionRuleDto[],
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

      // 2. Partial updates to collection fields
      const fieldsToUpdate: Record<string, any> = {};
      if (updateData.title !== undefined)
        fieldsToUpdate.title = updateData.title.trim();
      if (updateData.description !== undefined)
        fieldsToUpdate.description = updateData.description?.trim() ?? null;
      if (updateData.thumbnail !== undefined)
        fieldsToUpdate.thumbnail = updateData.thumbnail?.trim() ?? null;
      if (updateData.status !== undefined)
        fieldsToUpdate.status = updateData.status;

      if (Object.keys(fieldsToUpdate).length > 0) {
        await tx
          .update(collections)
          .set(fieldsToUpdate)
          .where(eq(collections.id, id));
      }

      // 3. If collectionRules is provided, replace existing rules
      if (rulesData !== undefined) {
        await tx
          .delete(collectionRules)
          .where(eq(collectionRules.collectionId, id));

        for (const rule of rulesData) {
          const [createdRule] = await tx
            .insert(collectionRules)
            .values({
              collectionId: id,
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

            // Handle collection target references
            if (rule.targetType === CollectionTargetType.COLLECTION) {
              for (const c of rule.conditions) {
                if (UUID_REGEX.test(c.value)) {
                  const [refCol] = await tx
                    .select({ id: collections.id })
                    .from(collections)
                    .where(eq(collections.id, c.value))
                    .limit(1);

                  if (refCol) {
                    await tx
                      .insert(collectionRuleReferences)
                      .values({
                        ruleId: createdRule.id,
                        referencedCollectionId: refCol.id,
                      })
                      .onConflictDoNothing();
                  }
                }
              }
            }
          }
        }
      }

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
      case 'STARTS_WITH':
        return ilike(column, `${value}%`);
      case 'ENDS_WITH':
        return ilike(column, `%${value}`);
      case 'IN':
        return inArray(column, Array.isArray(value) ? value : [value]);
      default:
        throw new BadRequestException(`Unsupported operator: ${operatorCode}`);
    }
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
        const normKey = this.normalizeKey(attributeName);

        // Handle category relationship via set_category
        if (normKey === 'category') {
          return exists(
            this.db
              .select({ id: setCategory.id })
              .from(setCategory)
              .where(
                and(
                  eq(setCategory.productId, products.id),
                  this.applyOperator(
                    setCategory.categoryId,
                    operatorCode,
                    value,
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

      case CollectionTargetType.VARIANT: {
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
   * Combines building conditions and executing the preview query.
   */
  async executePreview(
    includeClauses: SQL[],
    excludeClauses: SQL[],
    limit = 50,
  ): Promise<Product[]> {
    const whereClause = this.buildPreviewConditions(
      includeClauses,
      excludeClauses,
    );
    if (!whereClause) {
      return [];
    }
    return this.findPreviewProducts(whereClause, limit);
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
      case 'STARTS_WITH':
      case 'BEGINS_WITH':
        return 'STARTS_WITH';
      case 'ENDS_WITH':
        return 'ENDS_WITH';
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
    attributeId: string,
    operatorId: string,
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

  async fiendConditionsOperator(attributeId: string, operatorId: string) {
    return this.findConditionsOperator(attributeId, operatorId);
  }
}
