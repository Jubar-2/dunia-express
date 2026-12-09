import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionRepository } from './collection.repository.js';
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
  });
});
