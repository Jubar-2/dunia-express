import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  BrandsRepository,
  type BrandListItem,
  type BrandOptionItem,
  type PaginatedBrandsResult,
} from './brands.repository.js';
import { RedisService } from '../redis/redis.service.js';
import type { BrandStatus, NewBrand } from '../database/schema/index.js';
import { CreateBrandDto, UpdateBrandDto, QueryBrandDto } from './dto/index.js';

export const BRANDS_CACHE_KEY = 'brands';
export const BRANDS_CACHE_TTL_SECONDS = 15 * 24 * 60 * 60; // 1296000 (15 days)

function buildQuerySuffix(query?: QueryBrandDto): string {
  if (!query) return '';
  const entries = Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) return '';
  return entries.map(([k, v]) => `${k}=${String(v)}`).join('&');
}

@Injectable()
export class BrandsService {
  private readonly logger = new Logger(BrandsService.name);
  private readonly trackedCacheKeys = new Set<string>();
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private cacheVersion = 0;

  constructor(
    private readonly brandRepository: BrandsRepository,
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
          BRANDS_CACHE_TTL_SECONDS,
        );
        if (stored && cacheKey !== BRANDS_CACHE_KEY) {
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

  private async invalidateBrandsCache(): Promise<void> {
    this.cacheVersion += 1;
    this.inFlight.clear();

    const keysToDelete = [BRANDS_CACHE_KEY, ...this.trackedCacheKeys];
    this.trackedCacheKeys.clear();

    await this.redisService.del(...keysToDelete);
    if (typeof this.redisService.delByPattern === 'function') {
      await this.redisService.delByPattern(`${BRANDS_CACHE_KEY}:*`);
    }
  }

  async findAll(query?: QueryBrandDto): Promise<PaginatedBrandsResult> {
    const suffix = buildQuerySuffix(query);
    const cacheKey = suffix
      ? `${BRANDS_CACHE_KEY}:list:${suffix}`
      : BRANDS_CACHE_KEY;

    return this.getOrSetCache(cacheKey, () =>
      this.brandRepository.findAllBrands(query),
    );
  }

  async findOptions(
    status?: BrandStatus,
    search?: string,
  ): Promise<BrandOptionItem[]> {
    const normalizedStatus = status || 'all';
    const normalizedSearch = search?.trim().toLowerCase() || 'all';
    const cacheKey = `${BRANDS_CACHE_KEY}:options:${normalizedStatus}:${normalizedSearch}`;

    return this.getOrSetCache(cacheKey, () =>
      this.brandRepository.findBrandOptions(status, search),
    );
  }

  async findById(id: string): Promise<BrandListItem> {
    const cacheKey = `${BRANDS_CACHE_KEY}:detail:${id}`;
    return this.getOrSetCache(cacheKey, async () => {
      const brand = await this.brandRepository.findBrandById(id);
      if (!brand) {
        throw new NotFoundException(`Brand with ID '${id}' not found`);
      }
      return brand;
    });
  }

  async create(dto: CreateBrandDto): Promise<BrandListItem> {
    const normalizedName = dto.name.trim();
    if (!normalizedName) {
      throw new BadRequestException('Brand name cannot be empty');
    }

    const existingName =
      await this.brandRepository.findBrandByName(normalizedName);
    if (existingName) {
      throw new ConflictException(
        `Brand with name '${normalizedName}' already exists`,
      );
    }

    const brandData: NewBrand = {
      name: normalizedName,
      logo: dto.logo?.trim() || null,
      siteUrl: dto.siteUrl?.trim() || null,
      status: dto.status ?? 'active',
      featured: dto.featured ?? 'standard',
    };

    const created = await this.brandRepository.createBrand(brandData);
    await this.invalidateBrandsCache();
    return created;
  }

  async update(id: string, dto: UpdateBrandDto): Promise<BrandListItem> {
    const existing = await this.brandRepository.findBrandById(id);
    if (!existing) {
      throw new NotFoundException(`Brand with ID '${id}' not found`);
    }

    const updateData: Partial<NewBrand> = {};

    if (dto.name !== undefined) {
      const normalizedName = dto.name.trim();
      if (!normalizedName) {
        throw new BadRequestException('Brand name cannot be empty');
      }
      const nameExists = await this.brandRepository.findBrandByName(
        normalizedName,
        id,
      );
      if (nameExists) {
        throw new ConflictException(
          `Brand with name '${normalizedName}' already exists`,
        );
      }
      updateData.name = normalizedName;
    }

    if (dto.logo !== undefined) updateData.logo = dto.logo?.trim() || null;
    if (dto.siteUrl !== undefined) {
      updateData.siteUrl = dto.siteUrl?.trim() || null;
    }
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.featured !== undefined) updateData.featured = dto.featured;
    updateData.updatedAt = new Date();

    const updated = await this.brandRepository.updateBrand(id, updateData);
    if (!updated) {
      throw new NotFoundException(`Brand with ID '${id}' not found`);
    }

    await this.invalidateBrandsCache();
    return updated;
  }

  async delete(id: string): Promise<{ id: string; message: string }> {
    const existing = await this.brandRepository.findBrandById(id);
    if (!existing) {
      throw new NotFoundException(`Brand with ID '${id}' not found`);
    }

    if (existing.productsCount > 0) {
      throw new ConflictException(
        `Cannot delete brand '${existing.name}' because it is assigned to ${existing.productsCount} ${existing.productsCount === 1 ? 'product' : 'products'}. Unassign products first.`,
      );
    }

    await this.brandRepository.deleteBrand(id);
    await this.invalidateBrandsCache();
    return {
      id,
      message: 'Brand deleted successfully',
    };
  }
}
