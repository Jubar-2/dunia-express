import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  and,
  desc,
  asc,
  eq,
  ilike,
  inArray,
  or,
  sql,
  count,
} from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  brands,
  categories,
  collections,
  collectionProducts,
  products,
  productVariants,
  productImages,
  price,
  productCosting,
  productVariantImage,
  setCategory,
  tag,
  tagList,
  type Product,
  type NewProduct,
  type ProductVariant,
  type ProductImage,
  type Category,
  type Brand,
  type Collection,
  type TagList,
} from '../database/schema/index.js';
import { QueryProductDto } from './dto/query-product.dto.js';
import { CreateProductVariantDto } from './dto/create-product-variant.dto.js';
import { CreateProductImageDto } from './dto/create-product-image.dto.js';

export interface ProductDetail extends Product {
  brand?: {
    id: string;
    name: string;
    slug?: string;
    image?: string | null;
    logo?: string | null;
    isActive?: boolean;
  } | null;
  variants: ProductVariantResponse[];
  images: ProductImage[];
  category?: Category | null;
  collections?: Collection[];
  tags?: TagList[];
}

export interface ProductVariantResponse extends ProductVariant {
  price: string;
  image: string | null;
  altText: string | null;
}

@Injectable()
export class ProductRepository {
  private readonly logger = new Logger(ProductRepository.name);

  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  private async loadVariants(
    productId: string,
    client: DrizzleDB,
  ): Promise<ProductVariantResponse[]> {
    const rows = await client
      .select({
        variant: productVariants,
        price: price.regularPrice,
        image: productVariantImage,
      })
      .from(productVariants)
      .leftJoin(price, eq(productVariants.priceId, price.id))
      .leftJoin(
        productVariantImage,
        eq(productVariantImage.variantId, productVariants.id),
      )
      .where(eq(productVariants.productId, productId));
    return rows.map(({ variant, price: sellingPrice, image }) => ({
      ...variant,
      price: sellingPrice ?? '0',
      image: image?.image ?? null,
      altText: image?.altText ?? null,
    }));
  }

  private handleDbError(error: unknown): never {
    const pgError =
      (error as { cause?: any; code?: string; constraint?: string })?.cause ??
      (error as { code?: string; constraint?: string });
    const code = pgError?.code;
    const constraint = String(pgError?.constraint || '');

    if (code === '23505') {
      if (constraint.includes('slug')) {
        throw new ConflictException('Product with this slug already exists');
      }
      if (constraint.includes('sku')) {
        throw new ConflictException(
          'A product variant with this SKU already exists',
        );
      }
      throw new ConflictException('Duplicate value violates unique constraint');
    }

    if (code === '23503') {
      throw new BadRequestException(
        'Referenced brand, category, collection, or user does not exist',
      );
    }

    this.logger.error(
      'Database operation failed in ProductRepository',
      error instanceof Error ? error.stack : String(error),
    );
    throw new InternalServerErrorException(
      'Failed to save product. Please try again.',
    );
  }

  async findAll(
    query: QueryProductDto,
    tx?: DrizzleDB,
  ): Promise<{
    items: ProductDetail[];
    total: number;
    page: number;
    limit: number;
  }> {
    const client = tx ?? this.db;
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions: any[] = [];

    if (query.status) {
      conditions.push(eq(products.status, query.status));
    }

    if (query.productType) {
      conditions.push(eq(products.productType, query.productType));
    }

    if (query.userId) {
      conditions.push(eq(products.userId, query.userId));
    }

    if (query.brandId) {
      conditions.push(eq(products.brandId, query.brandId));
    }

    if (query.search && query.search.trim()) {
      const term = `%${query.search.trim()}%`;
      conditions.push(
        or(ilike(products.title, term), ilike(products.description, term)),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Count query
    const [countResult] = await client
      .select({ total: count() })
      .from(products)
      .where(whereClause);

    const total = Number(countResult?.total || 0);

    // Sorting
    const sortOrder = query.sortOrder?.toLowerCase() === 'asc' ? asc : desc;
    let orderColumn = products.createdAt;
    if (query.sortBy === 'title') {
      orderColumn = products.title as any;
    } else if (query.sortBy === 'regularPrice') {
      orderColumn = products.regularPrice as any;
    } else if (query.sortBy === 'updatedAt') {
      orderColumn = products.updatedAt as any;
    } else if (query.sortBy === 'productType') {
      orderColumn = products.productType as any;
    }

    const productRows = await client
      .select({
        product: products,
        brand: {
          id: brands.id,
          name: brands.name,
          slug: brands.slug,
          image: brands.image,
          logo: brands.image,
          isActive: brands.isActive,
        },
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(whereClause)
      .orderBy(sortOrder(orderColumn))
      .limit(limit)
      .offset(offset);

    if (productRows.length === 0) {
      return { items: [], total, page, limit };
    }

    const productIds = productRows.map((r) => r.product.id);

    // Batch fetch variants, images, categories, and collections
    const allVariants = await client
      .select({
        variant: productVariants,
        price: price.regularPrice,
        image: productVariantImage,
      })
      .from(productVariants)
      .leftJoin(price, eq(productVariants.priceId, price.id))
      .leftJoin(
        productVariantImage,
        eq(productVariantImage.variantId, productVariants.id),
      )
      .where(inArray(productVariants.productId, productIds));

    const allImages = await client
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.position));

    const allCategories = await client
      .select({
        productId: setCategory.productId,
        category: categories,
      })
      .from(setCategory)
      .innerJoin(categories, eq(setCategory.categoryId, categories.id))
      .where(inArray(setCategory.productId, productIds));

    const allCollections = await client
      .select({
        productId: collectionProducts.productId,
        collection: collections,
      })
      .from(collectionProducts)
      .innerJoin(
        collections,
        eq(collectionProducts.collectionId, collections.id),
      )
      .where(inArray(collectionProducts.productId, productIds));

    const variantsByProductId = new Map<string, ProductVariantResponse[]>();
    for (const row of allVariants) {
      const list = variantsByProductId.get(row.variant.productId) || [];
      list.push({
        ...row.variant,
        price: row.price ?? '0',
        image: row.image?.image ?? null,
        altText: row.image?.altText ?? null,
      });
      variantsByProductId.set(row.variant.productId, list);
    }

    const imagesByProductId = new Map<string, ProductImage[]>();
    for (const img of allImages) {
      const list = imagesByProductId.get(img.productId) || [];
      list.push(img);
      imagesByProductId.set(img.productId, list);
    }

    const categoryByProductId = new Map<string, Category>();
    for (const row of allCategories) {
      if (!categoryByProductId.has(row.productId)) {
        categoryByProductId.set(row.productId, row.category);
      }
    }

    const collectionsByProductId = new Map<string, Collection[]>();
    for (const row of allCollections) {
      const list = collectionsByProductId.get(row.productId) || [];
      list.push(row.collection);
      collectionsByProductId.set(row.productId, list);
    }

    const items: ProductDetail[] = productRows.map((row) => ({
      ...row.product,
      brand: row.brand?.id ? row.brand : null,
      variants: variantsByProductId.get(row.product.id) || [],
      images: imagesByProductId.get(row.product.id) || [],
      category: categoryByProductId.get(row.product.id) || null,
      collections: collectionsByProductId.get(row.product.id) || [],
    }));

    return { items, total, page, limit };
  }

  async findById(id: string, tx?: DrizzleDB): Promise<ProductDetail | null> {
    const client = tx ?? this.db;

    const rows = await client
      .select({
        product: products,
        brand: {
          id: brands.id,
          name: brands.name,
          slug: brands.slug,
          image: brands.image,
          logo: brands.image,
          isActive: brands.isActive,
        },
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(eq(products.id, id))
      .limit(1);

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];

    const variants = await this.loadVariants(id, client);

    const images = await client
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.position));

    const [catRow] = await client
      .select({ category: categories })
      .from(setCategory)
      .innerJoin(categories, eq(setCategory.categoryId, categories.id))
      .where(eq(setCategory.productId, id))
      .limit(1);

    const colRows = await client
      .select({ collection: collections })
      .from(collectionProducts)
      .innerJoin(
        collections,
        eq(collectionProducts.collectionId, collections.id),
      )
      .where(eq(collectionProducts.productId, id));

    const tagRows = await client
      .select({ tag: tagList })
      .from(tag)
      .innerJoin(tagList, eq(tag.tagListId, tagList.id))
      .where(eq(tag.productId, id));

    return {
      ...row.product,
      brand: row.brand?.id ? row.brand : null,
      variants,
      images,
      category: catRow?.category || null,
      collections: colRows.map((c) => c.collection),
      tags: tagRows.map((t) => t.tag),
    };
  }

  async findBySlug(
    slug: string,
    tx?: DrizzleDB,
  ): Promise<ProductDetail | null> {
    const client = tx ?? this.db;

    const rows = await client
      .select({
        product: products,
        brand: {
          id: brands.id,
          name: brands.name,
          slug: brands.slug,
          image: brands.image,
          logo: brands.image,
          isActive: brands.isActive,
        },
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(eq(products.slug, slug))
      .limit(1);

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];

    const variants = await this.loadVariants(row.product.id, client);

    const images = await client
      .select()
      .from(productImages)
      .where(eq(productImages.productId, row.product.id))
      .orderBy(asc(productImages.position));

    const [catRow] = await client
      .select({ category: categories })
      .from(setCategory)
      .innerJoin(categories, eq(setCategory.categoryId, categories.id))
      .where(eq(setCategory.productId, row.product.id))
      .limit(1);

    const colRows = await client
      .select({ collection: collections })
      .from(collectionProducts)
      .innerJoin(
        collections,
        eq(collectionProducts.collectionId, collections.id),
      )
      .where(eq(collectionProducts.productId, row.product.id));

    return {
      ...row.product,
      brand: row.brand?.id ? row.brand : null,
      variants,
      images,
      category: catRow?.category || null,
      collections: colRows.map((c) => c.collection),
    };
  }

  async findCategoryById(
    categoryId: string,
    tx?: DrizzleDB,
  ): Promise<Category | null> {
    const client = tx ?? this.db;
    const [cat] = await client
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);
    return cat || null;
  }

  async findBrandById(brandId: string, tx?: DrizzleDB): Promise<Brand | null> {
    const client = tx ?? this.db;
    const [b] = await client
      .select()
      .from(brands)
      .where(eq(brands.id, brandId))
      .limit(1);
    return b || null;
  }

  async findCollectionsByIds(
    collectionIds: string[],
    tx?: DrizzleDB,
  ): Promise<Collection[]> {
    if (collectionIds.length === 0) return [];
    const client = tx ?? this.db;
    return client
      .select()
      .from(collections)
      .where(inArray(collections.id, collectionIds));
  }

  private async syncProductTags(
    productId: string,
    rawTags: string[],
    tx: DrizzleDB,
  ): Promise<TagList[]> {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    const tagIds: string[] = [];
    const normalizedValues: string[] = [];

    for (const raw of rawTags) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      if (uuidRegex.test(trimmed)) {
        tagIds.push(trimmed);
      } else {
        normalizedValues.push(trimmed.toLowerCase());
      }
    }

    const uniqueIds = Array.from(new Set(tagIds));
    const uniqueValues = Array.from(new Set(normalizedValues));
    const resolvedTags: TagList[] = [];

    if (uniqueIds.length > 0) {
      const foundById = await tx
        .select()
        .from(tagList)
        .where(inArray(tagList.id, uniqueIds));
      if (foundById.length !== uniqueIds.length) {
        const foundSet = new Set(foundById.map((t) => t.id));
        const missingId = uniqueIds.find((id) => !foundSet.has(id));
        throw new NotFoundException(`Tag with ID '${missingId}' not found`);
      }
      resolvedTags.push(...foundById);
    }

    if (uniqueValues.length > 0) {
      const existingByValue = await tx
        .select()
        .from(tagList)
        .where(inArray(tagList.value, uniqueValues));
      resolvedTags.push(...existingByValue);

      const existingSet = new Set(existingByValue.map((t) => t.value));
      const missingValues = uniqueValues.filter((v) => !existingSet.has(v));

      if (missingValues.length > 0) {
        await tx
          .insert(tagList)
          .values(missingValues.map((value) => ({ value })))
          .onConflictDoNothing({ target: tagList.value });

        const insertedOrExisting = await tx
          .select()
          .from(tagList)
          .where(inArray(tagList.value, missingValues));
        resolvedTags.push(...insertedOrExisting);
      }
    }

    const targetTagMap = new Map<string, TagList>();
    for (const t of resolvedTags) {
      targetTagMap.set(t.id, t);
    }
    const targetTagIds = Array.from(targetTagMap.keys());

    const existingLinks = await tx
      .select()
      .from(tag)
      .where(eq(tag.productId, productId));
    const existingTagListIds = new Set(existingLinks.map((l) => l.tagListId));

    const toRemove = existingLinks
      .filter((l) => !targetTagMap.has(l.tagListId))
      .map((l) => l.tagListId);

    if (toRemove.length > 0) {
      await tx
        .delete(tag)
        .where(and(eq(tag.productId, productId), inArray(tag.tagListId, toRemove)));
    }

    const toAdd = targetTagIds.filter((id) => !existingTagListIds.has(id));
    if (toAdd.length > 0) {
      await tx
        .insert(tag)
        .values(toAdd.map((tagListId) => ({ productId, tagListId })))
        .onConflictDoNothing();
    }

    return Array.from(targetTagMap.values());
  }

  async create(
    productData: NewProduct,
    variantsData?: CreateProductVariantDto[],
    imagesData?: CreateProductImageDto[],
    categoryId?: string,
    collectionIds?: string[],
    tags?: string[],
  ): Promise<ProductDetail> {
    try {
      return await this.db.transaction(async (tx) => {
        const [createdProduct] = await tx
          .insert(products)
          .values(productData)
          .returning();

        let createdVariants: ProductVariant[] = [];
        const variantSkuToId = new Map<string, string>();

        if (variantsData && variantsData.length > 0) {
          const variantInserts = [];
          for (const v of variantsData) {
            const [sellingPrice] = await tx
              .insert(price)
              .values({
                regularPrice: String(v.price),
                type: 'VARIANT',
              })
              .returning({ id: price.id });
            variantInserts.push({
              productId: createdProduct.id,
              sku: v.sku.trim(),
              priceId: sellingPrice.id,
              compareAtPrice:
                v.compareAtPrice !== undefined
                  ? String(v.compareAtPrice)
                  : null,
              quantity: v.quantity ?? 0,
              buyAmount: String(v.buyAmount ?? 0),
            });
          }

          createdVariants = await tx
            .insert(productVariants)
            .values(variantInserts)
            .returning();

          for (let index = 0; index < createdVariants.length; index++) {
            const input = variantsData[index];
            if (input.taxAmount !== undefined) {
              await tx.insert(productCosting).values({
                priceId: createdVariants[index].priceId!,
                taxAmount: String(input.taxAmount),
                productVariantId: createdVariants[index].id,
              });
            }
            if (input.image) {
              await tx.insert(productVariantImage).values({
                variantId: createdVariants[index].id,
                image: input.image,
                altText: input.altText || null,
              });
            }
          }

          for (const cv of createdVariants) {
            variantSkuToId.set(cv.sku, cv.id);
          }
        }

        let createdImages: ProductImage[] = [];
        if (imagesData && imagesData.length > 0) {
          const imageInserts = imagesData.map((img, index) => ({
            productId: createdProduct.id,
            variantId: img.variantId || null,
            url: img.url,
            altText: img.altText || null,
            isThumbnail: img.isThumbnail ?? index === 0,
            position: img.position ?? index,
          }));

          createdImages = await tx
            .insert(productImages)
            .values(imageInserts)
            .returning();
        }

        let categoryData: Category | null = null;
        if (categoryId) {
          await tx.insert(setCategory).values({
            productId: createdProduct.id,
            categoryId,
          });

          const [cat] = await tx
            .select()
            .from(categories)
            .where(eq(categories.id, categoryId))
            .limit(1);
          categoryData = cat || null;
        }

        let collectionData: Collection[] = [];
        if (collectionIds && collectionIds.length > 0) {
          const uniqueCollectionIds = Array.from(new Set(collectionIds));
          await tx.insert(collectionProducts).values(
            uniqueCollectionIds.map((collectionId) => ({
              productId: createdProduct.id,
              collectionId,
            })),
          );

          collectionData = await tx
            .select()
            .from(collections)
            .where(inArray(collections.id, uniqueCollectionIds));
        }

        let brandData = null;
        if (createdProduct.brandId) {
          const [b] = await tx
            .select({
              id: brands.id,
              name: brands.name,
              slug: brands.slug,
              image: brands.image,
              logo: brands.image,
              isActive: brands.isActive,
            })
            .from(brands)
            .where(eq(brands.id, createdProduct.brandId))
            .limit(1);
          brandData = b || null;
        }

        let tagData: TagList[] = [];
        if (tags && tags.length > 0) {
          tagData = await this.syncProductTags(
            createdProduct.id,
            tags,
            tx as unknown as DrizzleDB,
          );
        }

        return {
          ...createdProduct,
          brand: brandData,
          variants: await this.loadVariants(
            createdProduct.id,
            tx as unknown as DrizzleDB,
          ),
          images: createdImages,
          category: categoryData,
          collections: collectionData,
          tags: tagData,
        };
      });
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      this.handleDbError(error);
    }
  }

  async update(
    id: string,
    productData: Partial<NewProduct>,
    variantsData?: CreateProductVariantDto[],
    imagesData?: CreateProductImageDto[],
    tags?: string[],
  ): Promise<ProductDetail | null> {
    return this.db.transaction(async (tx) => {
      const [updatedProduct] = await tx
        .update(products)
        .set(productData)
        .where(eq(products.id, id))
        .returning();

      if (!updatedProduct) {
        return null;
      }

      if (variantsData !== undefined) {
        const existingVariants = await tx
          .select()
          .from(productVariants)
          .where(eq(productVariants.productId, id));
        const existingBySku = new Map(
          existingVariants.map((v) => [v.sku.toLowerCase(), v]),
        );
        const retainedIds = new Set<string>();

        for (const input of variantsData) {
          const current = existingBySku.get(input.sku.trim().toLowerCase());
          if (current) {
            retainedIds.add(current.id);
            await tx
              .update(price)
              .set({ regularPrice: String(input.price), type: 'VARIANT' })
              .where(eq(price.id, current.priceId));
            await tx
              .update(productVariants)
              .set({
                sku: input.sku.trim(),
                compareAtPrice:
                  input.compareAtPrice !== undefined
                    ? String(input.compareAtPrice)
                    : null,
                quantity: input.quantity ?? 0,
                buyAmount: String(input.buyAmount ?? 0),
              })
              .where(eq(productVariants.id, current.id));

            const [existingCosting] = await tx
              .select()
              .from(productCosting)
              .where(eq(productCosting.productVariantId, current.id))
              .limit(1);
            if (existingCosting && input.taxAmount !== undefined) {
              await tx
                .update(productCosting)
                .set({
                  priceId: current.priceId,
                  taxAmount: String(input.taxAmount),
                })
                .where(eq(productCosting.id, existingCosting.id));
            } else if (!existingCosting && input.taxAmount !== undefined) {
              await tx.insert(productCosting).values({
                priceId: current.priceId,
                taxAmount: String(input.taxAmount),
                productVariantId: current.id,
              });
            }
            if (input.image !== undefined) {
              await tx
                .delete(productVariantImage)
                .where(eq(productVariantImage.variantId, current.id));
              if (input.image) {
                await tx.insert(productVariantImage).values({
                  variantId: current.id,
                  image: input.image,
                  altText: input.altText || null,
                });
              }
            }
            continue;
          }

          const [sellingPrice] = await tx
            .insert(price)
            .values({
              regularPrice: String(input.price),
              type: 'VARIANT',
            })
            .returning({ id: price.id });
          const [createdVariant] = await tx
            .insert(productVariants)
            .values({
              productId: id,
              sku: input.sku.trim(),
              priceId: sellingPrice.id,
              compareAtPrice:
                input.compareAtPrice !== undefined
                  ? String(input.compareAtPrice)
                  : null,
              quantity: input.quantity ?? 0,
              buyAmount: String(input.buyAmount ?? 0),
            })
            .returning();
          retainedIds.add(createdVariant.id);
          if (input.image) {
            await tx.insert(productVariantImage).values({
              variantId: createdVariant.id,
              image: input.image,
              altText: input.altText || null,
            });
          }
          if (input.taxAmount !== undefined) {
            await tx.insert(productCosting).values({
              priceId: sellingPrice.id,
              taxAmount: String(input.taxAmount),
              productVariantId: createdVariant.id,
            });
          }
        }

        for (const current of existingVariants) {
          if (!retainedIds.has(current.id)) {
            await tx
              .delete(productVariants)
              .where(eq(productVariants.id, current.id));
          }
        }
      }

      if (imagesData !== undefined) {
        await tx.delete(productImages).where(eq(productImages.productId, id));
        if (imagesData.length > 0) {
          const imageInserts = imagesData.map((img) => ({
            productId: id,
            variantId: img.variantId || null,
            url: img.url,
            altText: img.altText || null,
            isThumbnail: img.isThumbnail ?? false,
            position: img.position ?? 0,
          }));
          await tx.insert(productImages).values(imageInserts);
        }
      }

      if (tags !== undefined) {
        await this.syncProductTags(id, tags, tx as unknown as DrizzleDB);
      }

      return this.findById(id, tx as any);
    });
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id });
    return result.length > 0;
  }
}
