import { BadRequestException } from '@nestjs/common';
import { PgDialect, QueryBuilder } from 'drizzle-orm/pg-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyProductExcludePriority,
  CollectionRepository,
  selectHighestPrioritySource,
} from './collection.repository.js';
import { CollectionMatchType } from './dto/collectionRule.dto.js';
import { CollectionTargetType } from './dto/condition.dto.js';

describe('CollectionRepository', () => {
  let repository: CollectionRepository;
  let mockDb: any;

  beforeEach(() => {
    mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      innerJoin: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
      delete: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([]),
    };

    repository = new CollectionRepository(mockDb);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('Product source priority', () => {
    it('removes excluded automatic sources but retains manually sourced Products and all their origins', () => {
      const sources = new Map([
        ['manual-only', new Set(['MANUAL' as const])],
        ['condition-only', new Set(['CONDITION' as const])],
        ['collection-only', new Set(['COLLECTION' as const])],
        ['manual-and-condition', new Set(['MANUAL' as const, 'CONDITION' as const])],
        ['condition-and-collection', new Set(['CONDITION' as const, 'COLLECTION' as const])],
      ]);

      applyProductExcludePriority(sources, [
        'manual-only', 'condition-only', 'collection-only',
        'manual-and-condition', 'condition-and-collection',
      ]);

      expect([...sources.keys()]).toEqual(['manual-only', 'manual-and-condition']);
      expect([...sources.get('manual-and-condition')!]).toEqual(['MANUAL', 'CONDITION']);
    });

    it('selects a single source with priority MANUAL > CONDITION > COLLECTION', () => {
      expect(selectHighestPrioritySource(['COLLECTION', 'CONDITION', 'MANUAL'])).toBe('MANUAL');
      expect(selectHighestPrioritySource(['COLLECTION', 'MANUAL'])).toBe('MANUAL');
      expect(selectHighestPrioritySource(['COLLECTION', 'CONDITION'])).toBe('CONDITION');
      expect(selectHighestPrioritySource(['COLLECTION'])).toBe('COLLECTION');
      expect(selectHighestPrioritySource(['CONDITION'])).toBe('CONDITION');
      expect(selectHighestPrioritySource(['MANUAL'])).toBe('MANUAL');
      expect(selectHighestPrioritySource([])).toBeNull();
    });
  });

  describe('whitelisted columns', () => {
    it('should resolve whitelisted product columns', () => {
      expect(repository.getProductColumn('title')).toBeDefined();
      expect(repository.getProductColumn('regularPrice')).toBeDefined();
      expect(repository.getProductColumn('regular_price')).toBeDefined();
      expect(repository.getProductColumn('price')).toBeDefined();
      expect(repository.getProductColumn('vendor')).toBeDefined();
      expect(repository.getProductColumn('tag')).toBeDefined();
      expect(repository.getProductColumn('type')).toBeDefined();
    });

    it('should throw BadRequestException for unknown product column', () => {
      expect(() => repository.getProductColumn('malicious_column')).toThrow(
        BadRequestException,
      );
    });

    it('should resolve whitelisted variant columns', () => {
      expect(repository.getVariantColumn('price')).toBeDefined();
      expect(repository.getVariantColumn('sku')).toBeDefined();
      expect(repository.getVariantColumn('quantity')).toBeDefined();
      expect(repository.getVariantColumn('inventoryStock')).toBeDefined();
      expect(repository.getVariantColumn('compareAtPrice')).toBeDefined();
      expect(repository.getVariantColumn('variantTitle')).toBeDefined();
    });

    it('should throw BadRequestException for unknown variant column', () => {
      expect(() => repository.getVariantColumn('password')).toThrow(
        BadRequestException,
      );
    });

    it('should resolve collection column', () => {
      expect(repository.getCollectionColumn('collectionId')).toBeDefined();
      expect(repository.getCollectionColumn()).toBeDefined();
    });
  });

  describe('applyOperator', () => {
    it('should apply EQUALS operator', () => {
      const col = { name: 'test' };
      const sql = repository.applyOperator(col, 'EQUALS', 'value');
      expect(sql).toBeDefined();
    });

    it('should apply symbol = operator', () => {
      const col = { name: 'test' };
      const sql = repository.applyOperator(col, '=', 'value');
      expect(sql).toBeDefined();
    });

    it('should apply IN operator', () => {
      const col = { name: 'test' };
      const sql = repository.applyOperator(col, 'IN', ['a', 'b']);
      expect(sql).toBeDefined();
    });

    it('should apply CONTAINS, STARTS_WITH, ENDS_WITH operators', () => {
      const col = { name: 'test' };
      expect(repository.applyOperator(col, 'CONTAINS', 'term')).toBeDefined();
      expect(
        repository.applyOperator(col, 'STARTS_WITH', 'term'),
      ).toBeDefined();
      expect(repository.applyOperator(col, 'ENDS_WITH', 'term')).toBeDefined();
      expect(repository.applyOperator(col, 'DOES_NOT_CONTAIN', 'term')).toBeDefined();
    });

    it('should apply IS_SET and IS_NOT_SET without a comparison value', () => {
      const col = { name: 'test' };
      expect(repository.applyOperator(col, 'IS_SET', null)).toBeDefined();
      expect(repository.applyOperator(col, 'IS_NOT_SET', null)).toBeDefined();
    });

    it('should apply comparison operators (<, <=, >, >=)', () => {
      const col = { name: 'price' };
      expect(repository.applyOperator(col, 'LESS_THAN', 10)).toBeDefined();
      expect(
        repository.applyOperator(col, 'LESS_THAN_OR_EQUAL', 10),
      ).toBeDefined();
      expect(repository.applyOperator(col, 'GREATER_THAN', 10)).toBeDefined();
      expect(
        repository.applyOperator(col, 'GREATER_THAN_OR_EQUAL', 10),
      ).toBeDefined();
    });

    it('should throw BadRequestException for unsupported operator', () => {
      const col = { name: 'test' };
      expect(() => repository.applyOperator(col, 'DROP_TABLE', 'val')).toThrow(
        BadRequestException,
      );
    });
  });

  describe('compileCondition', () => {
    it('should compile PRODUCT condition directly', () => {
      const sql = repository.compileCondition(
        CollectionTargetType.PRODUCT,
        'title',
        'EQUALS',
        'Shoes',
      );
      expect(sql).toBeDefined();
    });

    it('should compile PRODUCT category condition using EXISTS subquery', () => {
      const sql = repository.compileCondition(
        CollectionTargetType.PRODUCT,
        'category',
        'EQUALS',
        'cat-uuid',
      );
      expect(sql).toBeDefined();
      expect(mockDb.select).toHaveBeenCalled();
    });

    it('should compile PRODUCT vendor name condition using EXISTS subquery', () => {
      const sql = repository.compileCondition(
        CollectionTargetType.PRODUCT,
        'vendor',
        'EQUALS',
        'Nike',
      );
      expect(sql).toBeDefined();
      expect(mockDb.select).toHaveBeenCalled();
    });

    it('should compile VARIANT condition using EXISTS subquery', () => {
      const sql = repository.compileCondition(
        CollectionTargetType.VARIANT,
        'price',
        'GREATER_THAN',
        100,
      );
      expect(sql).toBeDefined();
      expect(mockDb.select).toHaveBeenCalled();
    });

    it('should compile VARIANT product-level attributes against products and related tables', () => {
      const qb = new QueryBuilder();
      const dialect = new PgDialect();
      const sqlRepository = new CollectionRepository(qb as any);
      const tagUuid = '550e8400-e29b-41d4-a716-446655440000';
      const categoryUuid = '660e8400-e29b-41d4-a716-446655440000';

      // Status -> products.status
      const statusQuery = dialect.sqlToQuery(
        sqlRepository.compileCondition(
          CollectionTargetType.VARIANT,
          'Status',
          'EQUALS',
          'ACTIVE',
        ),
      );
      expect(statusQuery.sql).toContain('exists (select "id" from "product_variants"');
      expect(statusQuery.sql).toContain('"products"."status" = $1');
      expect(statusQuery.params).toEqual(['ACTIVE']);

      // Title -> products.title
      const titleQuery = dialect.sqlToQuery(
        sqlRepository.compileCondition(
          CollectionTargetType.VARIANT,
          'Title',
          'CONTAINS',
          'Home page',
        ),
      );
      expect(titleQuery.sql).toContain('exists (select "id" from "product_variants"');
      expect(titleQuery.sql).toContain('"products"."title" ilike $1');
      expect(titleQuery.params).toEqual(['%Home page%']);

      // Tag (string value) -> tag + tag_list.value
      const tagValueQuery = dialect.sqlToQuery(
        sqlRepository.compileCondition(
          CollectionTargetType.VARIANT,
          'Tag',
          'EQUALS',
          'Summer',
        ),
      );
      expect(tagValueQuery.sql).toContain('exists (select "id" from "product_variants"');
      expect(tagValueQuery.sql).toContain('from "tag" inner join "tag_list"');
      expect(tagValueQuery.sql).toContain('"tag_list"."value" = $1');
      expect(tagValueQuery.params).toEqual(['Summer']);

      // Tag (UUID value from dropdown) -> tag.tag_list_id
      const tagUuidQuery = dialect.sqlToQuery(
        sqlRepository.compileCondition(
          CollectionTargetType.VARIANT,
          'Tag',
          'EQUALS',
          tagUuid,
        ),
      );
      expect(tagUuidQuery.sql).toContain('exists (select "id" from "product_variants"');
      expect(tagUuidQuery.sql).toContain('"tag"."tag_list_id" = $1');
      expect(tagUuidQuery.params).toEqual([tagUuid]);

      // Type -> products.product_type
      const typeQuery = dialect.sqlToQuery(
        sqlRepository.compileCondition(
          CollectionTargetType.VARIANT,
          'Type',
          'EQUALS',
          'PHYSICAL',
        ),
      );
      expect(typeQuery.sql).toContain('exists (select "id" from "product_variants"');
      expect(typeQuery.sql).toContain('"products"."product_type" = $1');
      expect(typeQuery.params).toEqual(['PHYSICAL']);

      // Category -> set_category.category_id
      const categoryQuery = dialect.sqlToQuery(
        sqlRepository.compileCondition(
          CollectionTargetType.VARIANT,
          'Category',
          'EQUALS',
          categoryUuid,
        ),
      );
      expect(categoryQuery.sql).toContain('exists (select "id" from "product_variants"');
      expect(categoryQuery.sql).toContain('from "set_category"');
      expect(categoryQuery.sql).toContain('"set_category"."category_id" = $1');
      expect(categoryQuery.params).toEqual([categoryUuid]);

      // Variant-specific attribute (Variant Title) remains on product_variants
      const variantTitleQuery = dialect.sqlToQuery(
        sqlRepository.compileCondition(
          CollectionTargetType.VARIANT,
          'Variant Title',
          'CONTAINS',
          'Large',
        ),
      );
      expect(variantTitleQuery.sql).toContain('from "product_variants" inner join "price"');
      expect(variantTitleQuery.sql).toContain('"product_variants"."sku" ilike $1');
      expect(variantTitleQuery.sql).not.toContain('"products"."title"');
      expect(variantTitleQuery.params).toEqual(['%Large%']);

      // Unknown variant attribute is still rejected
      expect(() =>
        sqlRepository.compileCondition(
          CollectionTargetType.VARIANT,
          'unknown_attr',
          'EQUALS',
          'val',
        ),
      ).toThrow(BadRequestException);
    });

    it('should compile COLLECTION condition using EXISTS subquery', () => {
      const sql = repository.compileCondition(
        CollectionTargetType.COLLECTION,
        'collectionId',
        'EQUALS',
        'col-uuid',
      );
      expect(sql).toBeDefined();
      expect(mockDb.select).toHaveBeenCalled();
    });
  });

  describe('combineConditions and buildPreviewConditions', () => {
    it('should combine conditions with ALL (and)', () => {
      const sql = repository.combineConditions(CollectionMatchType.ALL, [
        'c1' as any,
        'c2' as any,
      ]);
      expect(sql).toBeDefined();
    });

    it('should combine conditions with ANY (or)', () => {
      const sql = repository.combineConditions(CollectionMatchType.ANY, [
        'c1' as any,
        'c2' as any,
      ]);
      expect(sql).toBeDefined();
    });

    it('should return undefined when building preview conditions with 0 INCLUDE clauses', () => {
      const sql = repository.buildPreviewConditions([], ['ex1' as any]);
      expect(sql).toBeUndefined();
    });

    it('should build preview conditions with INCLUDE and EXCLUDE clauses', () => {
      const sql = repository.buildPreviewConditions(
        ['inc1' as any],
        ['ex1' as any],
      );
      expect(sql).toBeDefined();
    });
  });

  describe('findPreviewProducts', () => {
    it('should return empty array if no conditions are provided', async () => {
      const result = await repository.findPreviewProducts();
      expect(result).toEqual([]);
      expect(mockDb.select).not.toHaveBeenCalled();
    });

    it('should query products table with where and limit', async () => {
      mockDb.limit.mockResolvedValue([{ id: 'p1', title: 'Product 1' }]);
      const result = await repository.findPreviewProducts(
        'some-sql' as any,
        20,
      );
      expect(result).toEqual([{ id: 'p1', title: 'Product 1' }]);
      expect(mockDb.limit).toHaveBeenCalledWith(20);
    });
  });

  describe('executePreview', () => {
    it('should attach images and variant selling prices to preview products', async () => {
      mockDb.leftJoin = vi.fn().mockReturnThis();
      mockDb.limit.mockResolvedValueOnce([{ id: 'p1', title: 'Product 1' }]);
      mockDb.orderBy
        .mockReturnValueOnce(mockDb)
        .mockResolvedValueOnce([
          {
            id: 'img-1',
            productId: 'p1',
            url: '/uploads/thumb.jpg',
            altText: 'Thumb',
            isThumbnail: true,
            position: 1,
          },
        ]);
      mockDb.where
        .mockReturnValueOnce(mockDb)
        .mockReturnValueOnce(mockDb)
        .mockResolvedValueOnce([
          {
            id: 'var-1',
            productId: 'p1',
            sku: 'SKU-1',
            regularPrice: '1250.00',
            compareAtPrice: '1500.00',
            image: null,
            altText: null,
          },
        ]);

      const result = await repository.executePreview(['inc-sql' as any], [], 10);

      expect(result).toEqual([
        {
          itemType: 'PRODUCT',
          id: 'p1',
          title: 'Product 1',
          regularPrice: '1250.00',
          images: [
            {
              id: 'img-1',
              productId: 'p1',
              url: '/uploads/thumb.jpg',
              altText: 'Thumb',
              isThumbnail: true,
              position: 1,
            },
          ],
          variants: [
            {
              id: 'var-1',
              productId: 'p1',
              sku: 'SKU-1',
              price: '1250.00',
              compareAtPrice: '1500.00',
              image: null,
              altText: null,
            },
          ],
        },
      ]);
    });

    it('should return distinct VARIANT items without parent products when variantIncludeClauses are provided', async () => {
      mockDb.leftJoin = vi.fn().mockReturnThis();
      mockDb.limit.mockResolvedValueOnce([
        {
          variantId: 'var-1',
          productId: 'p1',
          productTitle: 'Home page',
          productStatus: 'ACTIVE',
          sku: 'HP-SM',
          regularPrice: '500.00',
          compareAtPrice: '700.00',
          image: null,
          altText: null,
        },
        {
          variantId: 'var-1',
          productId: 'p1',
          productTitle: 'Home page',
          productStatus: 'ACTIVE',
          sku: 'HP-SM',
          regularPrice: '500.00',
          compareAtPrice: '700.00',
          image: null,
          altText: null,
        },
        {
          variantId: 'var-2',
          productId: 'p1',
          productTitle: 'Home page',
          productStatus: 'ACTIVE',
          sku: 'HP-LG',
          regularPrice: '650.00',
          compareAtPrice: null,
          image: '/uploads/lg.jpg',
          altText: 'Large variant',
        },
      ]);
      mockDb.orderBy
        .mockReturnValueOnce(mockDb) // findPreviewVariants outer orderBy
        .mockResolvedValueOnce([
          { variantId: 'var-1', attributeName: 'Size', value: 'Small' },
          { variantId: 'var-2', attributeName: 'Size', value: 'Large' },
        ])
        .mockResolvedValueOnce([
          {
            id: 'img-p1',
            productId: 'p1',
            url: '/uploads/product-thumb.jpg',
            altText: 'Home page',
            isThumbnail: true,
            position: 0,
          },
        ]);

      const result = await repository.executePreview(
        [],
        [],
        10,
        ['variant-sql' as any],
      );

      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({
        itemType: 'VARIANT',
        id: 'var-1',
        variantId: 'var-1',
        productId: 'p1',
        title: 'Small',
        productTitle: 'Home page',
        price: '500.00',
        image: '/uploads/product-thumb.jpg',
      });
      expect(result[1]).toMatchObject({
        itemType: 'VARIANT',
        id: 'var-2',
        variantId: 'var-2',
        productId: 'p1',
        title: 'Large',
        productTitle: 'Home page',
        price: '650.00',
        image: '/uploads/lg.jpg',
      });
    });

    it('should compile variant row conditions for product-level and variant-specific attributes', () => {
      const qb = new QueryBuilder();
      const dialect = new PgDialect();
      const sqlRepository = new CollectionRepository(qb as any);
      const tagUuid = '550e8400-e29b-41d4-a716-446655440000';
      const categoryUuid = '660e8400-e29b-41d4-a716-446655440000';

      const statusSql = dialect.sqlToQuery(
        sqlRepository.compileVariantRowCondition('Status', 'EQUALS', 'ACTIVE'),
      );
      expect(statusSql.sql).toBe('"products"."status" = $1');
      expect(statusSql.params).toEqual(['ACTIVE']);

      const titleSql = dialect.sqlToQuery(
        sqlRepository.compileVariantRowCondition('Title', 'CONTAINS', 'Home page'),
      );
      expect(titleSql.sql).toBe('"products"."title" ilike $1');
      expect(titleSql.params).toEqual(['%Home page%']);

      const tagValueSql = dialect.sqlToQuery(
        sqlRepository.compileVariantRowCondition('Tag', 'EQUALS', 'Summer'),
      );
      expect(tagValueSql.sql).toContain('from "tag" inner join "tag_list"');
      expect(tagValueSql.sql).toContain('"tag"."product_id" = "product_variants"."product_id"');
      expect(tagValueSql.sql).toContain('"tag_list"."value" = $1');
      expect(tagValueSql.params).toEqual(['Summer']);

      const tagUuidSql = dialect.sqlToQuery(
        sqlRepository.compileVariantRowCondition('Tag', 'EQUALS', tagUuid),
      );
      expect(tagUuidSql.sql).toContain('"tag"."tag_list_id" = $1');
      expect(tagUuidSql.params).toEqual([tagUuid]);

      const typeSql = dialect.sqlToQuery(
        sqlRepository.compileVariantRowCondition('Type', 'EQUALS', 'PHYSICAL'),
      );
      expect(typeSql.sql).toBe('"products"."product_type" = $1');
      expect(typeSql.params).toEqual(['PHYSICAL']);

      const categorySql = dialect.sqlToQuery(
        sqlRepository.compileVariantRowCondition('Category', 'EQUALS', categoryUuid),
      );
      expect(categorySql.sql).toContain('from "set_category"');
      expect(categorySql.sql).toContain('"set_category"."product_id" = "product_variants"."product_id"');
      expect(categorySql.sql).toContain('"set_category"."category_id" = $1');
      expect(categorySql.params).toEqual([categoryUuid]);

      const variantTitleSql = dialect.sqlToQuery(
        sqlRepository.compileVariantRowCondition('Variant Title', 'CONTAINS', 'Small'),
      );
      expect(variantTitleSql.sql).toContain('"product_variants"."sku" ilike $1');
      expect(variantTitleSql.sql).toContain('"variant_attribute_values"."value" ilike $2');
      expect(variantTitleSql.params).toEqual(['%Small%', '%Small%']);
    });
  });

  describe('findAllAttributes and findAllOperators', () => {
    it('should query and return attributes', async () => {
      const mockAttrs = [{ id: 'attr-1', attributeName: 'title' }];
      mockDb.from.mockResolvedValueOnce(mockAttrs);

      const result = await repository.findAllAttributes();
      expect(result).toEqual(mockAttrs);
    });

    it('should query and return operators', async () => {
      const mockOps = [{ id: 'op-1', operator: 'EQUALS' }];
      mockDb.from.mockResolvedValueOnce(mockOps);

      const result = await repository.findAllOperators();
      expect(result).toEqual(mockOps);
    });
  });

  describe('CRUD operations in repository', () => {
    it('should delete collection and return true if collection was deleted', async () => {
      mockDb.returning.mockResolvedValueOnce([{ id: 'c-1' }]);

      const result = await repository.deleteCollection('c-1');
      expect(result).toBe(true);
      expect(mockDb.delete).toHaveBeenCalled();
    });

    it('should return false if collection to delete was not found', async () => {
      mockDb.returning.mockResolvedValueOnce([]);

      const result = await repository.deleteCollection('non-existing');
      expect(result).toBe(false);
    });

    it('should perform full replace inside a transaction and propagate rollback errors', async () => {
      const collectionId = '11111111-1111-4111-8111-111111111111';
      const productId = '22222222-2222-4222-8222-222222222222';
      const refCollectionId = '33333333-3333-4333-8333-333333333333';
      const callOrder: string[] = [];
      let selectIndex = 0;

      const insertedPayloads: any[] = [];
      const makeTx = () => ({
        select: vi.fn().mockImplementation(() => {
          const current = selectIndex++;
          const chain: any = {
            from: vi.fn().mockReturnThis(),
            where: vi.fn().mockImplementation(() => {
              if (current === 0) return { limit: vi.fn().mockResolvedValue([{ id: collectionId }]) };
              if (current === 1) return Promise.resolve([{ id: 'old-cp-1' }]);
              if (current === 2) return Promise.resolve([{ id: 'old-rule-1' }]);
              if (current === 3) return Promise.resolve([{ id: productId }]);
              if (current === 4) return Promise.resolve([{ id: productId }]);
              if (current === 5) return Promise.resolve([{ id: refCollectionId }]);
              if (current === 6) return Promise.resolve([{ productId }]);
              return Promise.resolve([]);
            }),
          };
          return chain;
        }),
        update: vi.fn().mockImplementation(() => ({
          set: vi.fn().mockImplementation((values: any) => ({
            where: vi.fn().mockImplementation(() => {
              callOrder.push(`update:${Object.keys(values).join(',')}`);
              return Promise.resolve();
            }),
          })),
        })),
        delete: vi.fn().mockImplementation(() => ({
          where: vi.fn().mockImplementation(() => {
            callOrder.push('delete');
            return Promise.resolve();
          }),
        })),
        insert: vi.fn().mockImplementation(() => {
          const obj: any = {
            values: vi.fn().mockImplementation((vals: any) => {
              callOrder.push('insert');
              insertedPayloads.push(vals);
              return {
                returning: vi.fn().mockResolvedValue([{ id: 'new-id', productId }]),
                onConflictDoNothing: vi.fn().mockReturnValue({
                  returning: vi.fn().mockResolvedValue([{ id: 'new-cp-1', productId }]),
                }),
              };
            }),
          };
          return obj;
        }),
      });

      const tx = makeTx();
      mockDb.transaction = vi.fn().mockImplementation(async (fn: any) => fn(tx));
      vi.spyOn(repository, 'findCollectionById').mockResolvedValue({
        id: collectionId,
        title: 'Replaced',
      } as any);

      const result = await repository.updateCollection(
        collectionId,
        {
          title: 'Replaced',
          metaTitle: 'Meta Title',
          metaDescription: 'Meta Desc',
          metaKeywords: 'k1,k2',
        },
        [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: 'INCLUDE' as any,
            matchType: CollectionMatchType.ALL,
            conditions: [{ attributeId: 'a1', operatorId: 'o1', value: 'v1' }],
          },
        ],
        {
          manualProductIds: [productId, productId],
          collectionIds: [refCollectionId],
          productIncludeClauses: ['inc-sql' as any],
          productExcludeClauses: [],
          variantIncludeClauses: [],
        },
      );

      expect(result?.id).toBe(collectionId);
      expect(mockDb.transaction).toHaveBeenCalledTimes(1);
      // 6 deletes: collectionProductSources, collectionProducts, collectionVariants, collectionRuleReferences, conditions, collectionRules
      expect(callOrder.filter((c) => c === 'delete')).toHaveLength(6);
      // totalProductNumber updated with deduplicated count (1)
      expect(callOrder).toContain('update:totalProductNumber');
      // Only one collectionProductSources row inserted for productId, with MANUAL winning over CONDITION and COLLECTION
      const sourceInsertPayload = insertedPayloads.find(
        (payload) => Array.isArray(payload) && payload[0]?.collectionProductId,
      );
      expect(sourceInsertPayload).toEqual([
        { collectionProductId: 'new-cp-1', sourceType: 'MANUAL' },
      ]);

      // Rollback error propagation
      const failingTx = {
        ...tx,
        insert: vi.fn().mockImplementation(() => ({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockRejectedValue(new Error('DB insert failed')),
          }),
        })),
      };
      selectIndex = 0;
      mockDb.transaction = vi.fn().mockImplementation(async (fn: any) => fn(failingTx));
      await expect(
        repository.updateCollection(
          collectionId,
          { title: 'Will Fail' },
          [
            {
              targetType: CollectionTargetType.PRODUCT,
              actionType: 'INCLUDE' as any,
              matchType: CollectionMatchType.ALL,
              conditions: [{ attributeId: 'a1', operatorId: 'o1', value: 'v1' }],
            },
          ],
        ),
      ).rejects.toThrow('DB insert failed');
    });

    it('should persist VARIANT rule matches into collection_variants without adding parent products to collection_products', async () => {
      const collectionId = '11111111-1111-4111-8111-111111111111';
      const parentProductId = '22222222-2222-4222-8222-222222222222';
      const variantA = '33333333-3333-4333-8333-333333333333';
      const variantB = '44444444-4444-4444-8444-444444444444';

      const insertedValues: any[] = [];
      let updatedSet: any = null;
      const tx = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnThis(),
          innerJoin: vi.fn().mockReturnThis(),
          leftJoin: vi.fn().mockReturnThis(),
          where: vi.fn().mockResolvedValue([
            { id: variantA, productId: parentProductId },
            { id: variantA, productId: parentProductId }, // duplicate
            { id: variantB, productId: parentProductId },
          ]),
        })),
        insert: vi.fn().mockImplementation(() => ({
          values: vi.fn().mockImplementation((vals: any) => {
            insertedValues.push(vals);
            return {
              returning: vi.fn().mockResolvedValue([{ id: collectionId }]),
              onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
            };
          }),
        })),
        update: vi.fn().mockImplementation(() => ({
          set: vi.fn().mockImplementation((vals: any) => {
            updatedSet = vals;
            return { where: vi.fn().mockResolvedValue(undefined) };
          }),
        })),
      };

      mockDb.transaction = vi.fn().mockImplementation(async (fn: any) => fn(tx));
      vi.spyOn(repository, 'findCollectionById').mockResolvedValue({
        id: collectionId,
        variantIds: [variantA, variantB],
        productIds: [],
      } as any);

      await repository.createCollection(
        { title: 'Variant Collection' },
        undefined,
        {
          manualProductIds: [],
          collectionIds: [],
          productIncludeClauses: [],
          productExcludeClauses: [],
          variantIncludeClauses: ['variant-sql' as any],
        },
      );

      // First insert is collections row; second is deduplicated collection_variants rows (no collection_products insert!)
      expect(insertedValues).toHaveLength(2);
      expect(insertedValues[1]).toEqual([
        { collectionId, variantId: variantA, sourceType: 'CONDITION' },
        { collectionId, variantId: variantB, sourceType: 'CONDITION' },
      ]);
      expect(updatedSet).toEqual({ totalProductNumber: 2 });
    });

    it('should persist manual variantIds with MANUAL priority over CONDITION without duplicating rows', async () => {
      const collectionId = '11111111-1111-4111-8111-111111111111';
      const parentProductId = '22222222-2222-4222-8222-222222222222';
      const variantA = '33333333-3333-4333-8333-333333333333';
      const variantB = '44444444-4444-4444-8444-444444444444';

      const insertedValues: any[] = [];
      let selectCall = 0;
      const tx = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnThis(),
          innerJoin: vi.fn().mockReturnThis(),
          leftJoin: vi.fn().mockReturnThis(),
          where: vi.fn().mockImplementation(() => {
            selectCall += 1;
            if (selectCall === 1) return Promise.resolve([{ id: variantA }]);
            return Promise.resolve([
              { id: variantA, productId: parentProductId },
              { id: variantB, productId: parentProductId },
            ]);
          }),
        })),
        insert: vi.fn().mockImplementation(() => ({
          values: vi.fn().mockImplementation((vals: any) => {
            insertedValues.push(vals);
            return {
              returning: vi.fn().mockResolvedValue([{ id: collectionId }]),
              onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
            };
          }),
        })),
        update: vi.fn().mockImplementation(() => ({
          set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
        })),
      };

      mockDb.transaction = vi.fn().mockImplementation(async (fn: any) => fn(tx));
      vi.spyOn(repository, 'findCollectionById').mockResolvedValue({
        id: collectionId,
        variantIds: [variantA, variantB],
        productIds: [],
      } as any);

      await repository.createCollection(
        { title: 'Manual + Condition Variants' },
        undefined,
        {
          manualProductIds: [],
          manualVariantIds: [variantA, variantA],
          collectionIds: [],
          productIncludeClauses: [],
          productExcludeClauses: [],
          variantIncludeClauses: ['variant-sql' as any],
        },
      );

      expect(insertedValues).toHaveLength(2);
      expect(insertedValues[1]).toEqual([
        { collectionId, variantId: variantA, sourceType: 'MANUAL' },
        { collectionId, variantId: variantB, sourceType: 'CONDITION' },
      ]);
    });
  });
});
