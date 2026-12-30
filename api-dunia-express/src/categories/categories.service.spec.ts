import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CATEGORIES_CACHE_KEY,
  CATEGORIES_CACHE_TTL_SECONDS,
  CategoriesService,
} from './categories.service.js';
import {
  CategoriesRepository,
  type CategoryListItem,
} from './categories.repository.js';
import { RedisService } from '../redis/redis.service.js';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let repository: CategoriesRepository;
  let redisService: RedisService;

  const rootCategory: CategoryListItem = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Electronics',
    image: 'https://example.com/electronics.png',
    color: '#3B82F6',
    parentId: null,
    layer: 0,
    metaTitle: 'Electronics SEO',
    metaDescription: 'Shop electronics',
    metaKeywords: 'electronics, tech',
    label: 'Electronics',
    productsCount: 0,
    childrenCount: 0,
  };

  const subCategory: CategoryListItem = {
    id: '22222222-2222-4222-8222-222222222222',
    title: 'Phones',
    image: 'https://example.com/mobile.png',
    color: '#8B5CF6',
    parentId: rootCategory.id,
    layer: 1,
    metaTitle: null,
    metaDescription: null,
    metaKeywords: null,
    label: 'Phones',
    productsCount: 0,
    childrenCount: 0,
  };

  const subSubCategory: CategoryListItem = {
    id: '33333333-3333-4333-8333-333333333333',
    title: 'Smartphones',
    image: 'https://example.com/smartphones.png',
    color: '#10B981',
    parentId: subCategory.id,
    layer: 2,
    metaTitle: null,
    metaDescription: null,
    metaKeywords: null,
    label: 'Smartphones',
    productsCount: 1,
    childrenCount: 0,
  };

  beforeEach(() => {
    repository = {
      findAllCategories: vi.fn(),
      findPaginatedCategories: vi.fn(),
      findCategoryOptions: vi.fn(),
      findCategoryById: vi.fn(),
      findCategoryByTitle: vi.fn().mockResolvedValue(null),
      findCategoriesByParentId: vi.fn(),
      createCategory: vi.fn(),
      updateCategory: vi.fn(),
      deleteCategory: vi.fn(),
      isDescendantOf: vi.fn(),
    } as unknown as CategoriesRepository;

    redisService = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue(true),
      del: vi.fn().mockResolvedValue(1),
      delByPattern: vi.fn().mockResolvedValue(0),
      ttl: vi.fn().mockResolvedValue(CATEGORIES_CACHE_TTL_SECONDS),
    } as unknown as RedisService;

    service = new CategoriesService(repository, redisService);
  });

  describe('Redis caching (15-day TTL)', () => {
    it('caches findAll under "categories" key for 15 days and returns cached value on hit', async () => {
      vi.mocked(repository.findAllCategories).mockResolvedValue([rootCategory]);

      const first = await service.findAll();
      expect(first).toEqual([rootCategory]);
      expect(redisService.set).toHaveBeenCalledWith(
        CATEGORIES_CACHE_KEY,
        JSON.stringify([rootCategory]),
        1_296_000,
      );

      vi.mocked(repository.findAllCategories).mockClear();
      vi.mocked(redisService.get).mockResolvedValue(
        JSON.stringify([rootCategory]),
      );

      const second = await service.findAll();
      expect(second).toEqual([rootCategory]);
      expect(repository.findAllCategories).not.toHaveBeenCalled();
    });

    it('invalidates categories cache after create, update, and delete', async () => {
      vi.mocked(repository.createCategory).mockResolvedValue(rootCategory);
      vi.mocked(repository.findCategoryById).mockResolvedValue(rootCategory);
      vi.mocked(repository.updateCategory).mockResolvedValue(rootCategory);
      vi.mocked(repository.deleteCategory).mockResolvedValue(true);

      await service.create({ title: 'Electronics' });
      expect(redisService.del).toHaveBeenCalledWith(CATEGORIES_CACHE_KEY);
      expect(redisService.delByPattern).toHaveBeenCalledWith(
        `${CATEGORIES_CACHE_KEY}:*`,
      );

      vi.mocked(redisService.del).mockClear();
      vi.mocked(redisService.delByPattern).mockClear();
      await service.update(rootCategory.id, { title: 'Gadgets' });
      expect(redisService.del).toHaveBeenCalledWith(CATEGORIES_CACHE_KEY);
      expect(redisService.delByPattern).toHaveBeenCalledWith(
        `${CATEGORIES_CACHE_KEY}:*`,
      );

      vi.mocked(redisService.del).mockClear();
      vi.mocked(redisService.delByPattern).mockClear();
      await service.delete(rootCategory.id);
      expect(redisService.del).toHaveBeenCalledWith(CATEGORIES_CACHE_KEY);
      expect(redisService.delByPattern).toHaveBeenCalledWith(
        `${CATEGORIES_CACHE_KEY}:*`,
      );
    });

    it('does not invalidate categories cache when validation/delete fails', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue({
        ...rootCategory,
        childrenCount: 1,
      });

      await expect(service.delete(rootCategory.id)).rejects.toThrow(
        ConflictException,
      );
      expect(redisService.del).not.toHaveBeenCalled();
      expect(redisService.delByPattern).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return all categories when pagination params are omitted', async () => {
      vi.mocked(repository.findAllCategories).mockResolvedValue([
        rootCategory,
        subCategory,
      ]);

      const result = await service.findAll();
      expect(result).toHaveLength(2);
      expect(repository.findAllCategories).toHaveBeenCalledWith(undefined);
    });

    it('should delegate to findPaginatedCategories when page or limit is provided', async () => {
      const paginated = {
        items: [rootCategory],
        meta: { total: 2, page: 1, limit: 1, totalPages: 2 },
      };
      vi.mocked(repository.findPaginatedCategories).mockResolvedValue(paginated);

      const query = {
        page: 1,
        limit: 1,
        search: 'Electronics',
        sortBy: 'title' as const,
        sortOrder: 'asc' as const,
      };
      const result = await service.findAll(query);
      expect(result).toEqual(paginated);
      expect(repository.findPaginatedCategories).toHaveBeenCalledWith(query);
    });
  });

  describe('findOptions', () => {
    it('should return category options from repository', async () => {
      const options = [
        {
          id: rootCategory.id,
          title: rootCategory.title,
          label: rootCategory.label,
          color: rootCategory.color,
          image: rootCategory.image,
          parentId: null,
          layer: 0,
          productsCount: 0,
          childrenCount: 0,
        },
      ];
      vi.mocked(repository.findCategoryOptions).mockResolvedValue(options);

      const result = await service.findOptions('elec');
      expect(result).toEqual(options);
      expect(repository.findCategoryOptions).toHaveBeenCalledWith('elec');
    });
  });

  describe('findTree', () => {
    it('should build dynamic nested hierarchy without N+1 queries', async () => {
      vi.mocked(repository.findAllCategories).mockResolvedValue([
        rootCategory,
        subCategory,
        subSubCategory,
      ]);

      const tree = await service.findTree();

      expect(tree).toHaveLength(1);
      expect(tree[0].id).toBe(rootCategory.id);
      expect(tree[0].children).toHaveLength(1);
      expect(tree[0].children[0].id).toBe(subCategory.id);
      expect(tree[0].children[0].children).toHaveLength(1);
      expect(tree[0].children[0].children[0].id).toBe(subSubCategory.id);
      expect(tree[0].children[0].children[0].children).toEqual([]);
      expect(repository.findAllCategories).toHaveBeenCalledTimes(1);
    });
  });

  describe('findById & findChildren', () => {
    it('should return category when found', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(rootCategory);
      await expect(service.findById(rootCategory.id)).resolves.toEqual(
        rootCategory,
      );
    });

    it('should throw NotFoundException when category does not exist', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(null);
      await expect(service.findById('missing')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return direct children if parent exists', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(rootCategory);
      vi.mocked(repository.findCategoriesByParentId).mockResolvedValue([
        subCategory,
      ]);

      const result = await service.findChildren(rootCategory.id);
      expect(result).toEqual([subCategory]);
      expect(repository.findCategoriesByParentId).toHaveBeenCalledWith(
        rootCategory.id,
      );
    });
  });

  describe('create', () => {
    it('should calculate layer = 0 for root category and save SEO fields', async () => {
      vi.mocked(repository.createCategory).mockResolvedValue(rootCategory);

      const result = await service.create({
        title: ' Electronics ',
        image: ' https://example.com/electronics.png ',
        color: ' #3B82F6 ',
        layer: 99, // ignored; server computes 0
        metaTitle: ' Electronics SEO ',
        metaDescription: ' Shop electronics ',
        metaKeywords: ' electronics, tech ',
      });

      expect(result).toEqual(rootCategory);
      expect(repository.createCategory).toHaveBeenCalledWith({
        title: 'Electronics',
        image: 'https://example.com/electronics.png',
        color: '#3B82F6',
        parentId: null,
        layer: 0,
        metaTitle: 'Electronics SEO',
        metaDescription: 'Shop electronics',
        metaKeywords: 'electronics, tech',
      });
    });

    it('should calculate layer = parent.layer + 1 for child category', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(subCategory);
      vi.mocked(repository.createCategory).mockResolvedValue(subSubCategory);

      await service.create({
        title: 'Smartphones',
        parentId: subCategory.id,
      });

      expect(repository.createCategory).toHaveBeenCalledWith(
        expect.objectContaining({
          parentId: subCategory.id,
          layer: 2,
        }),
      );
    });

    it('should throw ConflictException on duplicate title', async () => {
      vi.mocked(repository.findCategoryByTitle).mockResolvedValue(rootCategory);

      await expect(
        service.create({ title: 'electronics' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException if parentId does not exist', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(null);

      await expect(
        service.create({
          title: 'Orphan',
          parentId: '99999999-9999-4999-8999-999999999999',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should throw BadRequestException on self-parenting', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(rootCategory);

      await expect(
        service.update(rootCategory.id, { parentId: rootCategory.id }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException on circular reference', async () => {
      vi.mocked(repository.findCategoryById)
        .mockResolvedValueOnce(rootCategory)
        .mockResolvedValueOnce(subCategory);
      vi.mocked(repository.isDescendantOf).mockResolvedValue(true);

      await expect(
        service.update(rootCategory.id, { parentId: subCategory.id }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should recalculate layer when moving a category under a new parent', async () => {
      vi.mocked(repository.findCategoryById)
        .mockResolvedValueOnce(subSubCategory)
        .mockResolvedValueOnce(rootCategory);
      vi.mocked(repository.isDescendantOf).mockResolvedValue(false);
      vi.mocked(repository.updateCategory).mockResolvedValue({
        ...subSubCategory,
        parentId: rootCategory.id,
        layer: 1,
      });

      const result = await service.update(subSubCategory.id, {
        parentId: rootCategory.id,
      });
      expect(result.layer).toBe(1);
      expect(repository.updateCategory).toHaveBeenCalledWith(
        subSubCategory.id,
        { parentId: rootCategory.id, layer: 1 },
      );
    });

    it('should reset layer to 0 when moved to root', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(subCategory);
      vi.mocked(repository.updateCategory).mockResolvedValue({
        ...subCategory,
        parentId: null,
        layer: 0,
      });

      const result = await service.update(subCategory.id, { parentId: null });
      expect(result.layer).toBe(0);
      expect(repository.updateCategory).toHaveBeenCalledWith(subCategory.id, {
        parentId: null,
        layer: 0,
      });
    });

    it('should throw ConflictException on duplicate title during update', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(subCategory);
      vi.mocked(repository.findCategoryByTitle).mockResolvedValue(rootCategory);

      await expect(
        service.update(subCategory.id, { title: 'Electronics' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('delete', () => {
    it('should delete leaf category without products', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(rootCategory);
      vi.mocked(repository.deleteCategory).mockResolvedValue(true);

      const result = await service.delete(rootCategory.id);
      expect(result).toEqual({
        id: rootCategory.id,
        message: 'Category deleted successfully',
      });
      expect(repository.deleteCategory).toHaveBeenCalledWith(rootCategory.id);
    });

    it('should block deletion when category has child categories', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue({
        ...rootCategory,
        childrenCount: 2,
      });

      await expect(service.delete(rootCategory.id)).rejects.toThrow(
        ConflictException,
      );
      expect(repository.deleteCategory).not.toHaveBeenCalled();
    });

    it('should block deletion when category is assigned to products', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue({
        ...rootCategory,
        productsCount: 3,
      });

      await expect(service.delete(rootCategory.id)).rejects.toThrow(
        ConflictException,
      );
      expect(repository.deleteCategory).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if category does not exist', async () => {
      vi.mocked(repository.findCategoryById).mockResolvedValue(null);

      await expect(service.delete(rootCategory.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
