import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  CategoriesRepository,
  type CategoryListItem,
  type CategoryOptionItem,
  type CategoryTreeItem,
  type PaginatedCategoriesResult,
} from './categories.repository.js';
import { RedisService } from '../redis/redis.service.js';
import type { NewCategory } from '../database/schema/index.js';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  QueryCategoryDto,
} from './dto/index.js';

export const CATEGORIES_CACHE_KEY = 'categories';
export const CATEGORIES_CACHE_TTL_SECONDS = 15 * 24 * 60 * 60; // 1296000 (15 days)

function buildQuerySuffix(query?: QueryCategoryDto): string {
  if (!query) return '';
  const entries = Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) return '';
  return entries.map(([k, v]) => `${k}=${String(v)}`).join('&');
}

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);
  private readonly trackedCacheKeys = new Set<string>();
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private cacheVersion = 0;

  constructor(
    private readonly categoryRepository: CategoriesRepository,
    private readonly redisService: RedisService,
  ) {}

  private async getOrSetCache<T>(
    cacheKey: string,
    fetcher: () => Promise<T>,
  ): Promise<T> {
    const cached = await this.redisService.get(cacheKey);
    if (cached !== null) {
      try {
        return JSON.parse(cached) as T;
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Failed to parse Redis cache for "${cacheKey}" (${message}); deleting and refetching.`,
        );
        await this.redisService.del(cacheKey);
      }
    }

    const existingInFlight = this.inFlight.get(cacheKey);
    if (existingInFlight) {
      return existingInFlight as Promise<T>;
    }

    const requestVersion = this.cacheVersion;
    const fetchPromise = (async (): Promise<T> => {
      const data = await fetcher();
      if (requestVersion === this.cacheVersion) {
        const stored = await this.redisService.set(
          cacheKey,
          JSON.stringify(data),
          CATEGORIES_CACHE_TTL_SECONDS,
        );
        if (stored && cacheKey !== CATEGORIES_CACHE_KEY) {
          this.trackedCacheKeys.add(cacheKey);
        }
      }
      return data;
    })();

    this.inFlight.set(cacheKey, fetchPromise);
    try {
      return await fetchPromise;
    } finally {
      if (this.inFlight.get(cacheKey) === fetchPromise) {
        this.inFlight.delete(cacheKey);
      }
    }
  }

  private async invalidateCategoriesCache(): Promise<void> {
    this.cacheVersion += 1;
    this.inFlight.clear();

    const keysToDelete = [CATEGORIES_CACHE_KEY, ...this.trackedCacheKeys];
    this.trackedCacheKeys.clear();

    await this.redisService.del(...keysToDelete);
    if (typeof this.redisService.delByPattern === 'function') {
      await this.redisService.delByPattern(`${CATEGORIES_CACHE_KEY}:*`);
    }
  }

  async findAll(
    query?: QueryCategoryDto,
  ): Promise<CategoryListItem[] | PaginatedCategoriesResult> {
    const suffix = buildQuerySuffix(query);
    const cacheKey = suffix
      ? `${CATEGORIES_CACHE_KEY}:list:${suffix}`
      : CATEGORIES_CACHE_KEY;

    return this.getOrSetCache<CategoryListItem[] | PaginatedCategoriesResult>(
      cacheKey,
      () => {
        if (query?.page !== undefined || query?.limit !== undefined) {
          return this.categoryRepository.findPaginatedCategories(query);
        }
        return this.categoryRepository.findAllCategories(query);
      },
    );
  }

  async findOptions(search?: string): Promise<CategoryOptionItem[]> {
    const normalizedSearch = search?.trim().toLowerCase() || 'all';
    const cacheKey = `${CATEGORIES_CACHE_KEY}:options:${normalizedSearch}`;
    return this.getOrSetCache(cacheKey, () =>
      this.categoryRepository.findCategoryOptions(search),
    );
  }

  async findTree(): Promise<CategoryTreeItem[]> {
    const cacheKey = `${CATEGORIES_CACHE_KEY}:tree`;
    return this.getOrSetCache(cacheKey, async () => {
      const allCategories = await this.categoryRepository.findAllCategories();

      const categoryMap = new Map<string, CategoryTreeItem>();
      for (const cat of allCategories) {
        categoryMap.set(cat.id, {
          ...cat,
          children: [],
        });
      }

      const roots: CategoryTreeItem[] = [];

      for (const cat of allCategories) {
        const item = categoryMap.get(cat.id)!;
        if (cat.parentId && categoryMap.has(cat.parentId)) {
          const parent = categoryMap.get(cat.parentId)!;
          parent.children.push(item);
        } else {
          roots.push(item);
        }
      }

      return roots;
    });
  }

  async findById(id: string): Promise<CategoryListItem> {
    const cacheKey = `${CATEGORIES_CACHE_KEY}:detail:${id}`;
    return this.getOrSetCache(cacheKey, async () => {
      const category = await this.categoryRepository.findCategoryById(id);
      if (!category) {
        throw new NotFoundException(`Category with ID '${id}' not found`);
      }
      return category;
    });
  }

  async findChildren(id: string): Promise<CategoryListItem[]> {
    const cacheKey = `${CATEGORIES_CACHE_KEY}:children:${id}`;
    return this.getOrSetCache(cacheKey, async () => {
      const parent = await this.categoryRepository.findCategoryById(id);
      if (!parent) {
        throw new NotFoundException(`Category with ID '${id}' not found`);
      }
      return this.categoryRepository.findCategoriesByParentId(id);
    });
  }

  async create(dto: CreateCategoryDto): Promise<CategoryListItem> {
    const trimmedTitle = dto.title.trim();
    if (!trimmedTitle) {
      throw new BadRequestException('Category title cannot be empty');
    }

    const duplicate =
      await this.categoryRepository.findCategoryByTitle(trimmedTitle);
    if (duplicate) {
      throw new ConflictException(
        `Category with title '${trimmedTitle}' already exists`,
      );
    }

    let layer = 0;
    if (dto.parentId) {
      const parent = await this.categoryRepository.findCategoryById(
        dto.parentId,
      );
      if (!parent) {
        throw new NotFoundException(
          `Parent category with ID '${dto.parentId}' not found`,
        );
      }
      layer = (parent.layer ?? 0) + 1;
    }

    const categoryData: NewCategory = {
      title: trimmedTitle,
      image: dto.image?.trim() || null,
      color: dto.color?.trim() || null,
      parentId: dto.parentId ?? null,
      layer,
      metaTitle: dto.metaTitle?.trim() || null,
      metaDescription: dto.metaDescription?.trim() || null,
      metaKeywords: dto.metaKeywords?.trim() || null,
    };

    const created = await this.categoryRepository.createCategory(categoryData);
    await this.invalidateCategoriesCache();
    return created;
  }

  async update(
    id: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryListItem> {
    const existing = await this.categoryRepository.findCategoryById(id);
    if (!existing) {
      throw new NotFoundException(`Category with ID '${id}' not found`);
    }

    const updateData: Partial<NewCategory> = {};

    if (dto.title !== undefined) {
      const trimmedTitle = dto.title.trim();
      if (!trimmedTitle) {
        throw new BadRequestException('Category title cannot be empty');
      }
      const duplicate = await this.categoryRepository.findCategoryByTitle(
        trimmedTitle,
        id,
      );
      if (duplicate) {
        throw new ConflictException(
          `Category with title '${trimmedTitle}' already exists`,
        );
      }
      updateData.title = trimmedTitle;
    }

    if (dto.parentId !== undefined) {
      if (dto.parentId === id) {
        throw new BadRequestException('A category cannot be its own parent');
      }

      if (dto.parentId === null) {
        updateData.parentId = null;
        updateData.layer = 0;
      } else {
        const targetParent = await this.categoryRepository.findCategoryById(
          dto.parentId,
        );
        if (!targetParent) {
          throw new NotFoundException(
            `Parent category with ID '${dto.parentId}' not found`,
          );
        }

        const isDescendant = await this.categoryRepository.isDescendantOf(
          dto.parentId,
          id,
        );
        if (isDescendant) {
          throw new BadRequestException(
            'Cannot move category under one of its descendants (circular reference detected)',
          );
        }

        updateData.parentId = dto.parentId;
        updateData.layer = (targetParent.layer ?? 0) + 1;
      }
    }

    if (dto.image !== undefined) updateData.image = dto.image?.trim() || null;
    if (dto.color !== undefined) updateData.color = dto.color?.trim() || null;
    if (dto.metaTitle !== undefined) {
      updateData.metaTitle = dto.metaTitle?.trim() || null;
    }
    if (dto.metaDescription !== undefined) {
      updateData.metaDescription = dto.metaDescription?.trim() || null;
    }
    if (dto.metaKeywords !== undefined) {
      updateData.metaKeywords = dto.metaKeywords?.trim() || null;
    }

    const updated = await this.categoryRepository.updateCategory(
      id,
      updateData,
    );
    if (!updated) {
      throw new NotFoundException(`Category with ID '${id}' not found`);
    }

    await this.invalidateCategoriesCache();
    return updated;
  }

  async delete(id: string): Promise<{ id: string; message: string }> {
    const existing = await this.categoryRepository.findCategoryById(id);
    if (!existing) {
      throw new NotFoundException(`Category with ID '${id}' not found`);
    }

    if (existing.childrenCount > 0) {
      throw new ConflictException(
        `Cannot delete category '${existing.label}' because it has ${existing.childrenCount} child ${existing.childrenCount === 1 ? 'category' : 'categories'}. Reassign or delete child categories first.`,
      );
    }

    if (existing.productsCount > 0) {
      throw new ConflictException(
        `Cannot delete category '${existing.label}' because it is assigned to ${existing.productsCount} ${existing.productsCount === 1 ? 'product' : 'products'}. Unassign products first.`,
      );
    }

    await this.categoryRepository.deleteCategory(id);
    await this.invalidateCategoriesCache();
    return {
      id,
      message: 'Category deleted successfully',
    };
  }
}
