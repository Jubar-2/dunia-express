import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionService } from './collection.service.js';
import { CollectionRepository } from './collection.repository.js';
import {
  CollectionActionType,
  CollectionMatchType,
} from './dto/collectionRule.dto.js';
import { CollectionTargetType } from './dto/condition.dto.js';
import { PreviewCollectionDto } from './dto/preview-collection.dto.js';
import { CreateCollectionDto } from './dto/create-collection.dto.js';
import { UpdateCollectionDto } from './dto/update-collection.dto.js';

describe('CollectionService', () => {
  let service: CollectionService;
  let repository: CollectionRepository;

  const validUuid = '123e4567-e89b-12d3-a456-426614174000';

  const mockAttributes = [
    {
      id: 'attr-1',
      attributeName: 'title',
      label: 'TITLE',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'attr-2',
      attributeName: 'regularPrice',
      label: 'PRICE',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockOperators = [
    {
      id: 'op-1',
      operator: 'EQUALS',
      title: 'Equals',
      value: '=',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'op-2',
      operator: 'GREATER_THAN',
      title: 'Greater Than',
      value: '>',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(() => {
    repository = {
      findAllAttributes: vi.fn().mockResolvedValue(mockAttributes),
      findAllOperators: vi.fn().mockResolvedValue(mockOperators),
      findConditionMetadata: vi.fn().mockResolvedValue([
        { ...mockAttributes[0], operators: [mockOperators[0]] },
        { ...mockAttributes[1], operators: [mockOperators[0], mockOperators[1]] },
      ]),
      compileCondition: vi.fn().mockReturnValue('mock-sql-expr' as any),
      compileVariantRowCondition: vi
        .fn()
        .mockReturnValue('mock-variant-sql-expr' as any),
      combineConditions: vi.fn().mockReturnValue('mock-combined-rule' as any),
      buildPreviewConditions: vi
        .fn()
        .mockReturnValue('mock-final-condition' as any),
      findPreviewProducts: vi.fn().mockResolvedValue([]),
      executePreview: vi.fn().mockResolvedValue([]),
      normalizeOperator: vi.fn((op: string) => op.toUpperCase()),
      createCollection: vi.fn(),
      findAllCollections: vi.fn(),
      findCollectionById: vi.fn(),
      updateCollection: vi.fn(),
      deleteCollection: vi.fn(),
    } as unknown as CollectionRepository;

    service = new CollectionService(repository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ---------------------------------------------------------------------------
  // CRUD API Tests
  // ---------------------------------------------------------------------------

  describe('create', () => {
    it('should throw BadRequestException when title is empty', async () => {
      const dto: CreateCollectionDto = {
        title: '   ',
      };
      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    });

    it('should create a collection without rules', async () => {
      const dto: CreateCollectionDto = {
        title: 'New Collection',
        description: 'Description',
        status: 'ACTIVE',
      };
      const mockCreated = { id: validUuid, ...dto, rules: [] } as any;
      vi.mocked(repository.createCollection).mockResolvedValue(mockCreated);

      const result = await service.create(dto);
      expect(result).toBe(mockCreated);
      expect(repository.createCollection).toHaveBeenCalledWith(
        {
          title: 'New Collection',
          description: 'Description',
          thumbnail: null,
          status: 'ACTIVE',
        },
        undefined,
        {
          manualProductIds: [],
          manualVariantIds: [],
          collectionIds: [],
          excludedCollectionIds: [],
          productIncludeClauses: [],
          productExcludeClauses: [],
          variantIncludeClauses: [],
        },
      );
    });

    it('should save a condition-based EXCLUDE rule', async () => {
      const rule = {
        targetType: CollectionTargetType.PRODUCT,
        actionType: CollectionActionType.EXCLUDE,
        matchType: CollectionMatchType.ANY,
        conditions: [
          {
            attributeId: 'attr-1',
            operatorId: 'op-1',
            value: 'Excluded',
          },
        ],
      };
      const dto: CreateCollectionDto = {
        title: 'Filtered Collection',
        collectionRules: [rule],
      };
      const mockCreated = { id: validUuid, ...dto, rules: [rule] } as any;
      vi.mocked(repository.createCollection).mockResolvedValue(mockCreated);

      const result = await service.create(dto);

      expect(result).toBe(mockCreated);
      expect(repository.createCollection).toHaveBeenCalledWith(
        {
          title: 'Filtered Collection',
          description: null,
          thumbnail: null,
          status: 'DRAFT',
        },
        [rule],
        {
          manualProductIds: [],
          manualVariantIds: [],
          collectionIds: [],
          excludedCollectionIds: [],
          productIncludeClauses: [],
          productExcludeClauses: ['mock-combined-rule'],
          variantIncludeClauses: [],
        },
      );
    });

    it('keeps manual products separate from automatic rule membership and passes references', async () => {
      const dto: CreateCollectionDto = {
        title: 'Mixed Collection',
        productIds: [validUuid],
        variantIds: ['323e4567-e89b-12d3-a456-426614174000'],
        collectionIds: ['223e4567-e89b-12d3-a456-426614174000'],
      };
      vi.mocked(repository.createCollection).mockResolvedValue({ id: validUuid } as any);

      await service.create(dto);

      expect(repository.createCollection).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Mixed Collection' }),
        undefined,
        expect.objectContaining({
          manualProductIds: [validUuid],
          manualVariantIds: ['323e4567-e89b-12d3-a456-426614174000'],
          collectionIds: ['223e4567-e89b-12d3-a456-426614174000'],
        }),
      );
    });

    it('keeps Product and Variant Include conditions in separate membership groups', async () => {
      const rules = [
        { targetType: CollectionTargetType.PRODUCT, actionType: CollectionActionType.INCLUDE, matchType: CollectionMatchType.ALL, conditions: [{ attributeId: 'attr-1', operatorId: 'op-1', value: 'A' }] },
        { targetType: CollectionTargetType.VARIANT, actionType: CollectionActionType.INCLUDE, matchType: CollectionMatchType.ANY, conditions: [{ attributeId: 'attr-1', operatorId: 'op-1', value: 'B' }] },
      ] as const;
      vi.mocked(repository.createCollection).mockResolvedValue({ id: validUuid } as any);

      await service.create({ title: 'Conditions', collectionRules: [...rules] as any });

      expect(repository.createCollection).toHaveBeenCalledWith(
        expect.any(Object),
        [...rules],
        expect.objectContaining({
          productIncludeClauses: ['mock-combined-rule'],
          variantIncludeClauses: ['mock-combined-rule'],
          productExcludeClauses: [],
        }),
      );
      expect(repository.compileCondition).toHaveBeenCalledWith(
        CollectionTargetType.PRODUCT, 'title', 'EQUALS', 'A',
      );
      expect(repository.compileVariantRowCondition).toHaveBeenCalledWith(
        'title', 'EQUALS', 'B',
      );
    });

    it('rejects Variant Exclude rules', async () => {
      await expect(service.create({
        title: 'Invalid',
        collectionRules: [{
          targetType: CollectionTargetType.VARIANT,
          actionType: CollectionActionType.EXCLUDE,
          matchType: CollectionMatchType.ANY,
          conditions: [{ attributeId: 'attr-1', operatorId: 'op-1', value: 'x' }],
        }],
      })).rejects.toThrow('Variant Exclude conditions are not supported');
    });

    it('allows Collection Exclude rules in create', async () => {
      const rule = {
        targetType: CollectionTargetType.COLLECTION,
        actionType: CollectionActionType.EXCLUDE,
        matchType: CollectionMatchType.ANY,
        conditions: [{ attributeId: 'attr-1', operatorId: 'op-1', value: validUuid }],
      };
      vi.mocked(repository.createCollection).mockResolvedValue({ id: validUuid, rules: [rule] } as any);

      await service.create({
        title: 'Exclude Collection',
        collectionRules: [rule],
      });

      expect(repository.createCollection).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Exclude Collection' }),
        [rule],
        expect.objectContaining({
          productExcludeClauses: ['mock-combined-rule'],
        }),
      );
    });

    it('should create a collection with valid rules and conditions', async () => {
      const dto: CreateCollectionDto = {
        title: 'Featured Collection',
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'op-1',
                value: 'Featured',
              },
            ],
          },
        ],
      };
      const mockCreated = { id: validUuid, ...dto } as any;
      vi.mocked(repository.createCollection).mockResolvedValue(mockCreated);

      const result = await service.create(dto);
      expect(result).toBe(mockCreated);
      expect(repository.createCollection).toHaveBeenCalledTimes(1);
    });

    it('should throw BadRequestException when rules have empty conditions', async () => {
      const dto: CreateCollectionDto = {
        title: 'Invalid Collection',
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [],
          },
        ],
      };
      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('should return paginated collections with meta', async () => {
      const mockRepoResult = {
        items: [{ id: validUuid, title: 'Summer Collection' }] as any,
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };
      vi.mocked(repository.findAllCollections).mockResolvedValue(mockRepoResult);

      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result).toEqual({
        success: true,
        data: mockRepoResult.items,
        meta: {
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      });
    });
  });

  describe('findById', () => {
    it('should throw BadRequestException if ID is not a valid UUID', async () => {
      await expect(service.findById('invalid-id')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException if collection not found', async () => {
      vi.mocked(repository.findCollectionById).mockResolvedValue(null);
      await expect(service.findById(validUuid)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return collection details when found', async () => {
      const mockCollection = { id: validUuid, title: 'Found', rules: [] } as any;
      vi.mocked(repository.findCollectionById).mockResolvedValue(mockCollection);

      const result = await service.findById(validUuid);
      expect(result).toBe(mockCollection);
    });
  });

  describe('update', () => {
    it('should throw BadRequestException if ID is not a valid UUID', async () => {
      await expect(
        service.update('invalid-id', { title: 'Updated' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if collection does not exist', async () => {
      vi.mocked(repository.findCollectionById).mockResolvedValue(null);
      await expect(
        service.update(validUuid, { title: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should replace metadata and related records even when collectionRules is omitted', async () => {
      const existing = { id: validUuid, title: 'Old Title', rules: [] } as any;
      const updated = { id: validUuid, title: 'New Title', rules: [] } as any;
      vi.mocked(repository.findCollectionById).mockResolvedValue(existing);
      vi.mocked(repository.updateCollection).mockResolvedValue(updated);

      const updateDto: UpdateCollectionDto = {
        title: 'New Title',
        metaTitle: 'SEO Title',
        metaDescription: 'SEO Desc',
        metaKeywords: 'seo, keywords',
        productIds: [validUuid],
        collectionIds: ['223e4567-e89b-12d3-a456-426614174000'],
        excludedCollectionIds: ['323e4567-e89b-12d3-a456-426614174000'],
      };
      const result = await service.update(validUuid, updateDto);
      expect(result).toBe(updated);
      expect(repository.updateCollection).toHaveBeenCalledWith(
        validUuid,
        {
          title: 'New Title',
          description: undefined,
          thumbnail: undefined,
          status: undefined,
          metaTitle: 'SEO Title',
          metaDescription: 'SEO Desc',
          metaKeywords: 'seo, keywords',
        },
        undefined,
        {
          manualProductIds: [validUuid],
          manualVariantIds: [],
          collectionIds: ['223e4567-e89b-12d3-a456-426614174000'],
          excludedCollectionIds: ['323e4567-e89b-12d3-a456-426614174000'],
          productIncludeClauses: [],
          productExcludeClauses: [],
          variantIncludeClauses: [],
        },
      );
    });

    it('should validate and replace rules and membership when collectionRules is provided', async () => {
      const existing = { id: validUuid, title: 'Old Title', rules: [] } as any;
      const updated = { id: validUuid, title: 'New Title', rules: [] } as any;
      vi.mocked(repository.findCollectionById).mockResolvedValue(existing);
      vi.mocked(repository.updateCollection).mockResolvedValue(updated);

      const rules = [
        {
          targetType: CollectionTargetType.PRODUCT,
          actionType: CollectionActionType.INCLUDE,
          matchType: CollectionMatchType.ALL,
          priority: 1,
          conditions: [
            {
              attributeId: 'attr-1',
              operatorId: 'op-1',
              value: 'New Rule',
            },
          ],
        },
        {
          targetType: CollectionTargetType.PRODUCT,
          actionType: CollectionActionType.EXCLUDE,
          matchType: CollectionMatchType.ANY,
          priority: 2,
          conditions: [
            {
              attributeId: 'attr-1',
              operatorId: 'op-1',
              value: 'Excluded',
            },
          ],
        },
        {
          targetType: CollectionTargetType.VARIANT,
          actionType: CollectionActionType.INCLUDE,
          matchType: CollectionMatchType.ANY,
          priority: 3,
          conditions: [
            {
              attributeId: 'attr-1',
              operatorId: 'op-1',
              value: 'Variant Value',
            },
          ],
        },
      ];

      const result = await service.update(validUuid, {
        title: 'New Title',
        collectionRules: rules,
      });
      expect(result).toBe(updated);
      expect(repository.updateCollection).toHaveBeenCalledWith(
        validUuid,
        {
          title: 'New Title',
          description: undefined,
          thumbnail: undefined,
          status: undefined,
          metaTitle: undefined,
          metaDescription: undefined,
          metaKeywords: undefined,
        },
        rules,
        {
          manualProductIds: [],
          manualVariantIds: [],
          collectionIds: [],
          excludedCollectionIds: [],
          productIncludeClauses: ['mock-combined-rule'],
          productExcludeClauses: ['mock-combined-rule'],
          variantIncludeClauses: ['mock-combined-rule'],
        },
      );
    });
  });

  describe('delete', () => {
    it('should throw BadRequestException if ID is not a valid UUID', async () => {
      await expect(service.delete('invalid-id')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException if collection does not exist', async () => {
      vi.mocked(repository.deleteCollection).mockResolvedValue(false);
      await expect(service.delete(validUuid)).rejects.toThrow(NotFoundException);
    });

    it('should delete collection and return success', async () => {
      vi.mocked(repository.deleteCollection).mockResolvedValue(true);
      const result = await service.delete(validUuid);
      expect(result).toEqual({
        success: true,
        message: 'Collection deleted successfully',
      });
    });
  });

  // ---------------------------------------------------------------------------
  // Preview API Tests
  // ---------------------------------------------------------------------------

  describe('preview', () => {
    it('should return empty array when collectionRules is empty', async () => {
      const dto: PreviewCollectionDto = { collectionRules: [] };
      const result = await service.preview(dto);
      expect(result).toEqual([]);
      expect(repository.findAllAttributes).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when rule has empty conditions', async () => {
      const dto: PreviewCollectionDto = {
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [],
          },
        ],
      };

      await expect(service.preview(dto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when attributeId is invalid', async () => {
      const dto: PreviewCollectionDto = {
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [
              {
                attributeId: 'unknown-attr',
                operatorId: 'op-1',
                value: 'test',
              },
            ],
          },
        ],
      };

      await expect(service.preview(dto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when operatorId is invalid', async () => {
      const dto: PreviewCollectionDto = {
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'unknown-op',
                value: 'test',
              },
            ],
          },
        ],
      };

      await expect(service.preview(dto)).rejects.toThrow(BadRequestException);
    });

    it('should return empty array if no INCLUDE rules are present', async () => {
      const dto: PreviewCollectionDto = {
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.EXCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'op-1',
                value: 'test',
              },
            ],
          },
        ],
      };

      const result = await service.preview(dto);
      expect(result).toEqual([]);
      expect(repository.executePreview).not.toHaveBeenCalled();
    });

    it('should delegate to repository.executePreview when valid INCLUDE rules exist', async () => {
      const mockProducts = [{ id: 'prod-1', title: 'iPhone' }] as any;
      vi.mocked(repository.executePreview).mockResolvedValue(mockProducts);

      const dto: PreviewCollectionDto = {
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'op-1',
                value: 'iPhone',
              },
            ],
          },
        ],
      };

      const result = await service.preview(dto);
      expect(result).toEqual(mockProducts);
      expect(repository.executePreview).toHaveBeenCalledTimes(1);
    });

    it('should evaluate VARIANT-only preview rules into variantIncludeClauses without productIncludeClauses', async () => {
      const mockVariants = [
        {
          itemType: 'VARIANT',
          id: 'var-1',
          variantId: 'var-1',
          productId: 'prod-1',
          title: 'Small',
          productTitle: 'Home page',
        },
      ] as any;
      vi.mocked(repository.executePreview).mockResolvedValue(mockVariants);

      const dto: PreviewCollectionDto = {
        collectionRules: [
          {
            targetType: CollectionTargetType.VARIANT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [
              { attributeId: 'attr-1', operatorId: 'op-1', value: 'Home page' },
            ],
          },
        ],
      };

      const result = await service.preview(dto);
      expect(result).toEqual(mockVariants);
      expect(repository.compileVariantRowCondition).toHaveBeenCalledWith(
        'title',
        'EQUALS',
        'Home page',
      );
      expect(repository.executePreview).toHaveBeenCalledWith(
        [],
        [],
        500,
        ['mock-combined-rule'],
      );
    });

    it('should apply condition-based include and exclude rules in preview', async () => {
      const dto: PreviewCollectionDto = {
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ANY,
            priority: 0,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'op-1',
                value: 'Phone',
              },
            ],
          },
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.EXCLUDE,
            matchType: CollectionMatchType.ANY,
            priority: 1,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'op-1',
                value: 'Case',
              },
            ],
          },
        ],
      };

      await service.preview(dto);

      expect(repository.compileCondition).toHaveBeenCalledTimes(2);
      expect(repository.executePreview).toHaveBeenCalledWith(
        ['mock-combined-rule'],
        ['mock-combined-rule'],
        500,
        [],
      );
    });

    it('should sort rules by priority before compiling', async () => {
      const dto: PreviewCollectionDto = {
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 10,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'op-1',
                value: 'Rule 2',
              },
            ],
          },
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 2,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'op-1',
                value: 'Rule 1',
              },
            ],
          },
        ],
      };

      await service.preview(dto);
      expect(repository.compileCondition).toHaveBeenNthCalledWith(
        1,
        CollectionTargetType.PRODUCT,
        'title',
        'EQUALS',
        'Rule 1',
      );
      expect(repository.compileCondition).toHaveBeenNthCalledWith(
        2,
        CollectionTargetType.PRODUCT,
        'title',
        'EQUALS',
        'Rule 2',
      );
    });
  });
});
