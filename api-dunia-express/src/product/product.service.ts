import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  ProductRepository,
  type FeaturedProductItem,
  type ProductDetail,
} from './product.repository.js';
import { RedisService } from '../redis/redis.service.js';
import {
  CreateProductDto,
  UpdateProductDto,
  QueryProductDto,
} from './dto/index.js';
import type { NewProduct } from '../database/schema/index.js';

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

const POSITIVE_INT_REGEX = /^[1-9]\d*$/;
const parsedFeaturedCacheTtl = Number.parseInt(
  process.env.FEATURED_PRODUCTS_CACHE_TTL_SECONDS ?? '',
  10,
);
export const FEATURED_PRODUCTS_CACHE_KEY =
  process.env.FEATURED_PRODUCTS_CACHE_KEY?.trim() || 'products:featured';
export const FEATURED_PRODUCTS_CACHE_TTL_SECONDS =
  Number.isInteger(parsedFeaturedCacheTtl) && parsedFeaturedCacheTtl > 0
    ? parsedFeaturedCacheTtl
    : 300;

export interface PaginatedFeaturedProductsResult {
  items: FeaturedProductItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

function isValidFeaturedCachePayload(
  value: unknown,
): value is PaginatedFeaturedProductsResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<PaginatedFeaturedProductsResult>;
  return (
    Array.isArray(candidate.items) &&
    typeof candidate.meta === 'object' &&
    candidate.meta !== null &&
    typeof candidate.meta.total === 'number' &&
    typeof candidate.meta.page === 'number' &&
    typeof candidate.meta.limit === 'number'
  );
}

@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);
  private readonly trackedFeaturedKeys = new Set<string>();
  private readonly inFlightFeatured = new Map<
    string,
    Promise<PaginatedFeaturedProductsResult>
  >();
  private featuredCacheVersion = 0;

  constructor(
    private readonly productRepository: ProductRepository,
    private readonly redisService: RedisService,
  ) {}

  private buildFeaturedCacheKey(page: number, limit: number): string {
    if (page === 1 && limit === 10) {
      return FEATURED_PRODUCTS_CACHE_KEY;
    }
    return `${FEATURED_PRODUCTS_CACHE_KEY}:${page}:${limit}`;
  }

  private async invalidateFeaturedCache(): Promise<void> {
    this.featuredCacheVersion += 1;
    this.inFlightFeatured.clear();

    const keysToDelete = [
      FEATURED_PRODUCTS_CACHE_KEY,
      ...this.trackedFeaturedKeys,
    ];
    this.trackedFeaturedKeys.clear();

    await this.redisService.del(...keysToDelete);
    if (typeof this.redisService.delByPattern === 'function') {
      await this.redisService.delByPattern(`${FEATURED_PRODUCTS_CACHE_KEY}:*`);
    }
  }

  async findFeatured(
    query: QueryProductDto,
  ): Promise<PaginatedFeaturedProductsResult> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));
    const cacheKey = this.buildFeaturedCacheKey(page, limit);

    // 1. Check Redis cache first (Cache-Aside)
    const cached = await this.redisService.get(cacheKey);
    if (cached !== null) {
      try {
        const parsed: unknown = JSON.parse(cached);
        if (isValidFeaturedCachePayload(parsed)) {
          return parsed;
        }
        this.logger.warn(
          `Invalid cache payload for "${cacheKey}"; deleting and refetching.`,
        );
        await this.redisService.del(cacheKey);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Failed to parse Redis cache for "${cacheKey}" (${message}); deleting and refetching.`,
        );
        await this.redisService.del(cacheKey);
      }
    }

    // 2. Cache stampede protection: share in-flight DB query for the same key
    const existingInFlight = this.inFlightFeatured.get(cacheKey);
    if (existingInFlight) {
      return existingInFlight;
    }

    const requestVersion = this.featuredCacheVersion;
    const fetchPromise = (async (): Promise<PaginatedFeaturedProductsResult> => {
      const result = await this.productRepository.findFeatured({
        ...query,
        page,
        limit,
      });
      const totalPages = Math.ceil(result.total / result.limit) || 1;
      const response: PaginatedFeaturedProductsResult = {
        items: result.items,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages,
          hasNextPage: result.page < totalPages,
          hasPreviousPage: result.page > 1,
        },
      };

      // 3. Store fresh result in Redis with EX TTL only if no invalidation occurred mid-flight
      if (requestVersion === this.featuredCacheVersion) {
        const stored = await this.redisService.set(
          cacheKey,
          JSON.stringify(response),
          FEATURED_PRODUCTS_CACHE_TTL_SECONDS,
        );
        if (stored && cacheKey !== FEATURED_PRODUCTS_CACHE_KEY) {
          this.trackedFeaturedKeys.add(cacheKey);
        }
      }

      return response;
    })();

    this.inFlightFeatured.set(cacheKey, fetchPromise);
    try {
      return await fetchPromise;
    } finally {
      if (this.inFlightFeatured.get(cacheKey) === fetchPromise) {
        this.inFlightFeatured.delete(cacheKey);
      }
    }
  }

  async findAllCursor(query: QueryProductDto) {
    const result = await this.productRepository.findAllCursor(query);
    return {
      success: true,
      data: result.items,
      meta: {
        limit: result.limit,
        hasNextPage: result.hasNextPage,
        nextCursor: result.nextCursor,
      },
    };
  }

  async findAll(query: QueryProductDto) {
    const result = await this.productRepository.findAll(query);
    const totalPages = Math.ceil(result.total / result.limit) || 1;
    return {
      items: result.items,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages,
        hasNextPage: result.page < totalPages,
        hasPreviousPage: result.page > 1,
      },
    };
  }

  async findProductTypes(search?: string) {
    return this.productRepository.findProductTypes(search);
  }

  async createProductType(title: string, label?: string) {
    const trimmedTitle = title.trim();
    const trimmedLabel = (label ?? trimmedTitle).trim();
    if (!trimmedTitle) {
      throw new BadRequestException('Product type title cannot be empty');
    }
    if (trimmedTitle.length > 255) {
      throw new BadRequestException(
        'Product type title must be 255 characters or fewer',
      );
    }
    if (!trimmedLabel) {
      throw new BadRequestException('Product type label cannot be empty');
    }
    if (trimmedLabel.length > 255) {
      throw new BadRequestException(
        'Product type label must be 255 characters or fewer',
      );
    }
    return this.productRepository.findOrCreateProductType(
      trimmedTitle,
      trimmedLabel,
    );
  }

  async findTags(search?: string) {
    return this.productRepository.findTags(search);
  }

  async createTag(value: string) {
    const trimmed = value.trim();
    if (!trimmed) throw new BadRequestException('Tag value cannot be empty');
    if (trimmed.length > 255) {
      throw new BadRequestException('Tag value must be 255 characters or fewer');
    }
    return this.productRepository.findOrCreateTag(trimmed);
  }

  async findById(id: number): Promise<ProductDetail> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }
    return product;
  }

  async findByIdOrSlug(idOrSlug: string): Promise<ProductDetail> {
    let product: ProductDetail | null = null;

    if (POSITIVE_INT_REGEX.test(idOrSlug)) {
      const numericId = Number(idOrSlug);
      if (Number.isSafeInteger(numericId)) {
        product = await this.productRepository.findById(numericId);
      }
    }

    if (!product) {
      product = await this.productRepository.findBySlug(idOrSlug);
    }

    if (!product) {
      throw new NotFoundException(`Product '${idOrSlug}' not found`);
    }

    return product;
  }

  async create(dto: CreateProductDto, userId: string): Promise<ProductDetail> {
    if (!userId) {
      throw new BadRequestException('Authenticated user ID is required');
    }
    const defaultPrice = dto.price ?? dto.regularPrice;
    if ((!dto.variants || dto.variants.length === 0) && defaultPrice === undefined) {
      throw new BadRequestException(
        'A price is required when creating a product without variants',
      );
    }
    if (
      dto.compareAtPrice !== undefined &&
      defaultPrice !== undefined &&
      dto.compareAtPrice < defaultPrice
    ) {
      throw new BadRequestException(
        'Compare-at price must be greater than or equal to the selling price',
      );
    }
    if (
      dto.offerPrice !== undefined &&
      dto.regularPrice !== undefined &&
      dto.offerPrice > dto.regularPrice
    ) {
      throw new BadRequestException(
        'Offer price must not exceed the regular price',
      );
    }
    let slug = dto.slug?.trim().toLowerCase();

    if (!slug) {
      const baseSlug = slugify(dto.title);
      slug = baseSlug;
      let counter = 1;
      while (await this.productRepository.findBySlug(slug)) {
        slug = `${baseSlug}-${counter}`;
        counter++;
      }
    } else {
      const existing = await this.productRepository.findBySlug(slug);
      if (existing) {
        throw new ConflictException(
          `Product with slug '${slug}' already exists`,
        );
      }
    }

    if (dto.variants && dto.variants.length > 0) {
      if (
        dto.variants.some(
          (variant) =>
            variant.compareAtPrice != null &&
            variant.compareAtPrice < variant.price,
        )
      ) {
        throw new BadRequestException(
          'Variant compare-at price must be greater than or equal to its selling price',
        );
      }
      const skus = dto.variants
        .map((v) => v.sku?.trim().toUpperCase())
        .filter((sku): sku is string => Boolean(sku));
      const uniqueSkus = new Set(skus);
      if (uniqueSkus.size !== skus.length) {
        throw new BadRequestException(
          'Duplicate SKUs provided in product variants',
        );
      }
    }

    if (dto.categoryId) {
      const category = await this.productRepository.findCategoryById(
        dto.categoryId,
      );
      if (!category) {
        throw new NotFoundException(
          `Category with ID '${dto.categoryId}' not found`,
        );
      }
    }

    if (dto.brandId) {
      const brand = await this.productRepository.findBrandById(dto.brandId);
      if (!brand) {
        throw new NotFoundException(`Brand with ID '${dto.brandId}' not found`);
      }
    }

    if (dto.productTypeId !== undefined && dto.productTypeId !== null) {
      const productTypeRecord =
        await this.productRepository.findProductTypeById(dto.productTypeId);
      if (!productTypeRecord) {
        throw new NotFoundException(
          `Product type with ID '${dto.productTypeId}' not found`,
        );
      }
    }

    if (dto.collectionIds && dto.collectionIds.length > 0) {
      const uniqueIds = Array.from(new Set(dto.collectionIds));
      const foundCollections =
        await this.productRepository.findCollectionsByIds(uniqueIds);
      if (foundCollections.length !== uniqueIds.length) {
        const foundSet = new Set(foundCollections.map((c) => c.id));
        const missingId = uniqueIds.find((id) => !foundSet.has(id));
        throw new NotFoundException(
          `Collection with ID '${missingId}' not found`,
        );
      }
    }

    const productData: NewProduct = {
      userId,
      title: dto.title.trim(),
      slug,
      description: dto.description || null,
      featured: dto.featured ?? false,
      status: dto.status || 'DRAFT',
      productType: dto.productType || 'PHYSICAL',
      brandId: dto.brandId || null,
      productTypeId: dto.productTypeId ?? null,
      metaTitle: dto.metaTitle || null,
      metaDescription: dto.metaDescription || null,
      metaKeywords: dto.metaKeywords || null,
      canonicalUrl: dto.canonicalUrl || null,
      ogTitle: dto.ogTitle || null,
      ogDescription: dto.ogDescription || null,
      ogImage: dto.ogImage || null,
    };

    const variantsToCreate =
      dto.variants && dto.variants.length > 0
        ? dto.variants
        : [
            {
              sku: dto.sku?.trim() || null,
              price: defaultPrice ?? 0,
              compareAtPrice: dto.compareAtPrice ?? dto.offerPrice,
              quantity: 0,
              taxAmount: 0,
            },
          ];

    const created = await this.productRepository.create(
      productData,
      variantsToCreate,
      dto.images,
      dto.categoryId,
      dto.collectionIds,
      dto.tags,
    );
    await this.invalidateFeaturedCache();
    return created;
  }

  async update(id: number, dto: UpdateProductDto): Promise<ProductDetail> {
    const existing = await this.productRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    let slug = dto.slug?.trim().toLowerCase();
    if (slug && slug !== existing.slug) {
      const slugExists = await this.productRepository.findBySlug(slug);
      if (slugExists && slugExists.id !== id) {
        throw new ConflictException(
          `Product with slug '${slug}' already exists`,
        );
      }
    }

    if (dto.variants && dto.variants.length > 0) {
      if (
        dto.variants.some(
          (variant) =>
            variant.compareAtPrice != null &&
            variant.compareAtPrice < variant.price,
        )
      ) {
        throw new BadRequestException(
          'Variant compare-at price must be greater than or equal to its selling price',
        );
      }
      const skus = dto.variants
        .map((v) => v.sku?.trim().toUpperCase())
        .filter((sku): sku is string => Boolean(sku));
      const uniqueSkus = new Set(skus);
      if (uniqueSkus.size !== skus.length) {
        throw new BadRequestException(
          'Duplicate SKUs provided in product variants',
        );
      }
    }

    if (dto.brandId) {
      const brand = await this.productRepository.findBrandById(dto.brandId);
      if (!brand) {
        throw new NotFoundException(`Brand with ID '${dto.brandId}' not found`);
      }
    }

    if (dto.productTypeId !== undefined && dto.productTypeId !== null) {
      const productTypeRecord =
        await this.productRepository.findProductTypeById(dto.productTypeId);
      if (!productTypeRecord) {
        throw new NotFoundException(
          `Product type with ID '${dto.productTypeId}' not found`,
        );
      }
    }

    if (dto.categoryId) {
      const category = await this.productRepository.findCategoryById(
        dto.categoryId,
      );
      if (!category) {
        throw new NotFoundException(
          `Category with ID '${dto.categoryId}' not found`,
        );
      }
    }

    if (dto.collectionIds && dto.collectionIds.length > 0) {
      const uniqueIds = Array.from(new Set(dto.collectionIds));
      const foundCollections =
        await this.productRepository.findCollectionsByIds(uniqueIds);
      if (foundCollections.length !== uniqueIds.length) {
        const foundSet = new Set(foundCollections.map((c) => c.id));
        const missingId = uniqueIds.find((id) => !foundSet.has(id));
        throw new NotFoundException(
          `Collection with ID '${missingId}' not found`,
        );
      }
    }

    const updateData: Partial<NewProduct> = {};
    if (dto.title !== undefined) updateData.title = dto.title.trim();
    if (slug !== undefined) updateData.slug = slug;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.featured !== undefined) updateData.featured = dto.featured;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.productType !== undefined) updateData.productType = dto.productType;
    if (dto.brandId !== undefined) updateData.brandId = dto.brandId || null;
    if (dto.productTypeId !== undefined) {
      updateData.productTypeId = dto.productTypeId ?? null;
    }
    if (dto.metaTitle !== undefined)
      updateData.metaTitle = dto.metaTitle || null;
    if (dto.metaDescription !== undefined)
      updateData.metaDescription = dto.metaDescription || null;
    if (dto.metaKeywords !== undefined)
      updateData.metaKeywords = dto.metaKeywords || null;
    if (dto.canonicalUrl !== undefined)
      updateData.canonicalUrl = dto.canonicalUrl || null;
    if (dto.ogTitle !== undefined) updateData.ogTitle = dto.ogTitle || null;
    if (dto.ogDescription !== undefined)
      updateData.ogDescription = dto.ogDescription || null;
    if (dto.ogImage !== undefined) updateData.ogImage = dto.ogImage || null;

    const updated = await this.productRepository.update(
      id,
      updateData,
      dto.variants,
      dto.images,
      dto.tags,
      dto.categoryId,
      dto.collectionIds,
    );

    if (!updated) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    await this.invalidateFeaturedCache();
    return updated;
  }

  async delete(id: number): Promise<{ id: number; message: string }> {
    const existing = await this.productRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    await this.productRepository.delete(id);
    await this.invalidateFeaturedCache();
    return {
      id,
      message: 'Product deleted successfully',
    };
  }
}
