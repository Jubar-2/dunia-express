import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductRepository, type ProductDetail } from './product.repository.js';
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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class ProductService {
  constructor(private readonly productRepository: ProductRepository) {}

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

  async findById(id: string): Promise<ProductDetail> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }
    return product;
  }

  async findByIdOrSlug(idOrSlug: string): Promise<ProductDetail> {
    let product: ProductDetail | null = null;

    if (UUID_REGEX.test(idOrSlug)) {
      product = await this.productRepository.findById(idOrSlug);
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
      status: dto.status || 'DRAFT',
      productType: dto.productType || 'PHYSICAL',
      brandId: dto.brandId || null,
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

    return this.productRepository.create(
      productData,
      variantsToCreate,
      dto.images,
      dto.categoryId,
      dto.collectionIds,
      dto.tags,
    );
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductDetail> {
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
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.productType !== undefined) updateData.productType = dto.productType;
    if (dto.brandId !== undefined) updateData.brandId = dto.brandId || null;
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

    return updated;
  }

  async delete(id: string): Promise<{ id: string; message: string }> {
    const existing = await this.productRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    await this.productRepository.delete(id);
    return {
      id,
      message: 'Product deleted successfully',
    };
  }
}
