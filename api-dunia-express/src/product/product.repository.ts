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
import { generateCursor } from 'drizzle-cursor';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  brands,
  categories,
  collections,
  collectionProducts,
  products,
  productTypes,
  productVariants,
  productImages,
  inventory,
  DEFAULT_LOCATION_ID,
  locations,
  price,
  productCosting,
  productVariantImage,
  unitPrice,
  unit,
  subUnit,
  productVariantAttributeValues,
  variantAttributes,
  variantAttributeValues,
  setCategory,
  tag,
  tagList,
  type Product,
  type NewProduct,
  type ProductTypeRecord,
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
    logo?: string | null;
    siteUrl?: string | null;
    status?: string;
    featured?: string;
  } | null;
  variants: ProductVariantResponse[];
  images: ProductImage[];
  category?: Category | null;
  productTypeRef?: ProductTypeRecord | null;
  collections?: Collection[];
  tags?: TagList[];
  options?: ProductOptionResponse[];
}

export interface ProductVariantResponse extends ProductVariant {
  price: string;
  compareAtPrice?: string | null;
  taxAmount?: string;
  image: string | null;
  altText: string | null;
  onHand?: number;
  locationId?: string;
  inventory?: Array<{
    locationId: string;
    onHand: number;
    available: number;
    committed: number;
    unavailable: number;
  }>;
  optionValues?: Array<{ name: string; value: string }>;
  unitPrice?: {
    totalAmount: string;
    baseMeasureAmount: string;
    unit: string;
    subUnit: string;
  } | null;
}

export interface ProductOptionResponse {
  name: string;
  values: string[];
}

export interface FeaturedProductItem {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  thumbnail: string | null;
  thumbnailAlt: string | null;
  price: number | null;
  compareAtPrice: number | null;
  brand: {
    id: string;
    name: string;
    logo: string | null;
  } | null;
}

@Injectable()
export class ProductRepository {
  private readonly logger = new Logger(ProductRepository.name);

  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findProductTypes(search = ''): Promise<ProductTypeRecord[]> {
    const term = search.trim();
    return this.db
      .select()
      .from(productTypes)
      .where(
        term
          ? or(
              ilike(productTypes.title, `%${term}%`),
              ilike(productTypes.label, `%${term}%`),
            )
          : undefined,
      )
      .orderBy(asc(productTypes.label));
  }

  async findProductTypeById(id: number): Promise<ProductTypeRecord | null> {
    const rows = await this.db
      .select()
      .from(productTypes)
      .where(eq(productTypes.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findOrCreateProductType(
    rawTitle: string,
    rawLabel?: string,
  ): Promise<ProductTypeRecord> {
    const title = rawTitle.trim();
    const label = rawLabel?.trim() || title;

    const existing = await this.db
      .select()
      .from(productTypes)
      .where(
        or(
          sql`lower(${productTypes.title}) = lower(${title})`,
          sql`lower(${productTypes.label}) = lower(${label})`,
        ),
      )
      .limit(1);
    if (existing[0]) return existing[0];

    try {
      const inserted = await this.db
        .insert(productTypes)
        .values({ title, label })
        .onConflictDoNothing()
        .returning();
      if (inserted[0]) return inserted[0];
    } catch (error) {
      this.handleDbError(error);
    }

    const raced = await this.db
      .select()
      .from(productTypes)
      .where(
        or(
          sql`lower(${productTypes.title}) = lower(${title})`,
          sql`lower(${productTypes.label}) = lower(${label})`,
        ),
      )
      .limit(1);
    if (raced[0]) return raced[0];
    throw new InternalServerErrorException('Could not create product type');
  }

  async findTags(search = ''): Promise<TagList[]> {
    const term = search.trim();
    return this.db
      .select()
      .from(tagList)
      .where(term ? ilike(tagList.value, `%${term}%`) : undefined)
      .orderBy(asc(tagList.value));
  }

  async findOrCreateTag(rawValue: string): Promise<TagList> {
    const value = rawValue.trim();
    const existing = await this.db
      .select()
      .from(tagList)
      .where(sql`lower(${tagList.value}) = lower(${value})`)
      .limit(1);
    if (existing[0]) return existing[0];

    try {
      const inserted = await this.db
        .insert(tagList)
        .values({ value })
        .onConflictDoNothing({ target: tagList.value })
        .returning();
      if (inserted[0]) return inserted[0];
    } catch (error) {
      this.handleDbError(error);
    }

    const raced = await this.db
      .select()
      .from(tagList)
      .where(sql`lower(${tagList.value}) = lower(${value})`)
      .limit(1);
    if (raced[0]) return raced[0];
    throw new InternalServerErrorException('Could not create tag');
  }

  private async loadVariants(
    productId: number,
    client: DrizzleDB,
  ): Promise<ProductVariantResponse[]> {
    const rows = await client
      .select({
        variant: productVariants,
        price: price.regularPrice,
        compareAtPrice: price.compareAtPrice,
        image: productVariantImage,
      })
      .from(productVariants)
      .leftJoin(price, eq(productVariants.priceId, price.id))
      .leftJoin(
        productVariantImage,
        eq(productVariantImage.variantId, productVariants.id),
      )
      .where(eq(productVariants.productId, productId));
    if (rows.length === 0) return [];

    const variantIds = rows.map(({ variant }) => variant.id);
    const costingRows = await client
      .select({
        id: productCosting.id,
        priceId: productCosting.priceId,
        taxAmount: productCosting.taxAmount,
        productVariantId: productCosting.productVariantId,
      })
      .from(productCosting)
      .where(inArray(productCosting.productVariantId, variantIds));
    const inventoryRows = await client
      .select()
      .from(inventory)
      .where(inArray(inventory.variantId, variantIds));
    const optionRows = await client
      .select({
        variantId: productVariantAttributeValues.productVariantId,
        name: variantAttributes.name,
        value: variantAttributeValues.value,
      })
      .from(productVariantAttributeValues)
      .innerJoin(
        variantAttributeValues,
        eq(
          productVariantAttributeValues.attributeValueId,
          variantAttributeValues.id,
        ),
      )
      .innerJoin(
        variantAttributes,
        eq(variantAttributeValues.attributeId, variantAttributes.id),
      )
      .where(inArray(productVariantAttributeValues.productVariantId, variantIds));
    const priceIds = rows
      .map(({ variant }) => variant.priceId)
      .filter((id): id is string => Boolean(id));
    const unitPriceRows = await client
      .select({
        priceId: unitPrice.priceId,
        totalAmount: unitPrice.totalAmount,
        baseMeasureAmount: unitPrice.baseMeasureAmount,
        unit: unit.name,
        subUnit: subUnit.name,
      })
      .from(unitPrice)
      .innerJoin(unit, eq(unitPrice.unitId, unit.id))
      .innerJoin(subUnit, eq(unitPrice.subUnitId, subUnit.id))
      .where(inArray(unitPrice.priceId, priceIds));
    const costingByVariant = new Map(
      costingRows.map((row) => [row.productVariantId, row]),
    );
    const inventoryByVariant = new Map<
      number,
      (typeof inventoryRows)[number][]
    >();
    for (const row of inventoryRows) {
      const current = inventoryByVariant.get(row.variantId) ?? [];
      current.push(row);
      inventoryByVariant.set(row.variantId, current);
    }
    const optionsByVariant = new Map<
      number,
      Array<{ name: string; value: string }>
    >();
    for (const row of optionRows) {
      const current = optionsByVariant.get(row.variantId) ?? [];
      current.push({ name: row.name, value: row.value });
      optionsByVariant.set(row.variantId, current);
    }
    const unitPriceByPriceId = new Map(
      unitPriceRows.map((row) => [row.priceId, row]),
    );

    return rows.map(({ variant, price: sellingPrice, compareAtPrice, image }) => {
      const stock = inventoryByVariant.get(variant.id) ?? [];
      return {
        ...variant,
        price: sellingPrice ?? '0',
        compareAtPrice: compareAtPrice ?? null,
        taxAmount: costingByVariant.get(variant.id)?.taxAmount ?? '0',
        image: image?.image ?? null,
        altText: image?.altText ?? null,
        onHand: stock[0]?.onHand,
        locationId: stock[0]?.locationId,
        inventory: stock.map((row) => ({
          locationId: row.locationId,
          onHand: row.onHand,
          available: row.available,
          committed: row.committed,
          unavailable: row.unavailable,
        })),
        optionValues: optionsByVariant.get(variant.id) ?? [],
        unitPrice: unitPriceByPriceId.get(variant.priceId) ?? null,
      };
    });
  }

  private getProductOptions(
    variants: ProductVariantResponse[],
  ): ProductOptionResponse[] {
    const grouped = new Map<string, Set<string>>();
    for (const variant of variants) {
      for (const option of variant.optionValues ?? []) {
        const values = grouped.get(option.name) ?? new Set<string>();
        values.add(option.value);
        grouped.set(option.name, values);
      }
    }
    return Array.from(grouped, ([name, values]) => ({
      name,
      values: Array.from(values),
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

  private buildFilterConditions(query: QueryProductDto) {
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

    if (query.categoryId) {
      conditions.push(
        sql`exists (select 1 from set_category sc where sc.product_id = ${products.id} and sc.category_id = ${query.categoryId})`,
      );
    }

    if (query.productTypeId !== undefined) {
      conditions.push(eq(products.productTypeId, query.productTypeId));
    }

    const hasMinPrice =
      query.minPrice !== undefined && Number.isFinite(query.minPrice);
    const hasMaxPrice =
      query.maxPrice !== undefined && Number.isFinite(query.maxPrice);

    if (hasMinPrice || hasMaxPrice) {
      const priceChecks = [];
      if (hasMinPrice) {
        priceChecks.push(sql`p.regular_price >= ${query.minPrice}`);
      }
      if (hasMaxPrice) {
        priceChecks.push(sql`p.regular_price <= ${query.maxPrice}`);
      }
      conditions.push(
        sql`exists (
          select 1
          from product_variants pv
          inner join price p on p.id = pv.price_id
          where pv.product_id = ${products.id}
            and ${sql.join(priceChecks, sql` and `)}
        )`,
      );
    }

    if (query.search && query.search.trim()) {
      const trimmedSearch = query.search.trim();
      const term = `%${trimmedSearch}%`;
      const parsedSearchId = /^[1-9]\d*$/.test(trimmedSearch)
        ? Number(trimmedSearch)
        : NaN;
      const exactId = Number.isSafeInteger(parsedSearchId)
        ? eq(products.id, parsedSearchId)
        : undefined;
      conditions.push(
        or(
          ilike(products.title, term),
          ilike(products.description, term),
          sql`exists (select 1 from product_variants pv where pv.product_id = ${products.id} and pv.sku ilike ${term})`,
          exactId,
        ),
      );
    }

    return conditions;
  }

  private resolveSortConfig(query: QueryProductDto) {
    const sortDirection: 'ASC' | 'DESC' =
      query.sortOrder?.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    if (query.sortBy === 'title') {
      return {
        sortKey: 'title' as const,
        sortColumn: products.title,
        sortDirection,
      };
    }
    if (query.sortBy === 'updatedAt') {
      return {
        sortKey: 'updatedAt' as const,
        sortColumn: products.updatedAt,
        sortDirection,
      };
    }
    if (query.sortBy === 'productType') {
      return {
        sortKey: 'productType' as const,
        sortColumn: products.productType,
        sortDirection,
      };
    }
    return {
      sortKey: 'createdAt' as const,
      sortColumn: products.createdAt,
      sortDirection,
    };
  }

  private async hydrateProducts(
    productRows: Array<{
      product: Product;
      brand: {
        id: string | null;
        name: string | null;
        logo: string | null;
        siteUrl: string | null;
        status: Brand['status'] | null;
        featured: Brand['featured'] | null;
      } | null;
    }>,
    client: DrizzleDB,
  ): Promise<ProductDetail[]> {
    if (productRows.length === 0) return [];

    const productIds = productRows.map((r) => r.product.id);

    const allVariants = await client
      .select({
        variant: productVariants,
        price: price.regularPrice,
        compareAtPrice: price.compareAtPrice,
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

    const variantsByProductId = new Map<number, ProductVariantResponse[]>();
    for (const row of allVariants) {
      const list = variantsByProductId.get(row.variant.productId) || [];
      list.push({
        ...row.variant,
        price: row.price ?? '0',
        compareAtPrice: row.compareAtPrice ?? null,
        image: row.image?.image ?? null,
        altText: row.image?.altText ?? null,
      });
      variantsByProductId.set(row.variant.productId, list);
    }

    const imagesByProductId = new Map<number, ProductImage[]>();
    for (const img of allImages) {
      const list = imagesByProductId.get(img.productId) || [];
      list.push(img);
      imagesByProductId.set(img.productId, list);
    }

    const categoryByProductId = new Map<number, Category>();
    for (const row of allCategories) {
      if (!categoryByProductId.has(row.productId)) {
        categoryByProductId.set(row.productId, row.category);
      }
    }

    const collectionsByProductId = new Map<number, Collection[]>();
    for (const row of allCollections) {
      const list = collectionsByProductId.get(row.productId) || [];
      list.push(row.collection);
      collectionsByProductId.set(row.productId, list);
    }

    const productTypeIds = Array.from(
      new Set(
        productRows
          .map((r) => r.product.productTypeId)
          .filter((id): id is number => id !== null && id !== undefined),
      ),
    );
    const productTypeById = new Map<number, ProductTypeRecord>();
    if (productTypeIds.length > 0) {
      const typeRows = await client
        .select()
        .from(productTypes)
        .where(inArray(productTypes.id, productTypeIds));
      for (const item of typeRows) {
        productTypeById.set(item.id, item);
      }
    }

    return productRows.map((row) => ({
      ...row.product,
      brand: row.brand?.id
        ? (row.brand as NonNullable<ProductDetail['brand']>)
        : null,
      productTypeRef: row.product.productTypeId
        ? (productTypeById.get(row.product.productTypeId) ?? null)
        : null,
      variants: variantsByProductId.get(row.product.id) || [],
      images: imagesByProductId.get(row.product.id) || [],
      category: categoryByProductId.get(row.product.id) || null,
      collections: collectionsByProductId.get(row.product.id) || [],
    }));
  }

  async findAllCursor(
    query: QueryProductDto,
    tx?: DrizzleDB,
  ): Promise<{
    items: ProductDetail[];
    limit: number;
    hasNextPage: boolean;
    nextCursor: string | null;
  }> {
    const client = tx ?? this.db;
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const { sortKey, sortColumn, sortDirection } = this.resolveSortConfig(query);

    const productCursor = generateCursor({
      cursors: [
        {
          order: sortDirection,
          key: sortKey,
          schema: sortColumn,
        },
      ],
      primaryCursor: {
        order: sortDirection,
        key: 'id',
        schema: products.id,
      },
    });

    const conditions = this.buildFilterConditions(query);
    if (query.cursor && query.cursor.trim()) {
      const cursorWhere = productCursor.where(query.cursor.trim());
      if (cursorWhere) {
        conditions.push(cursorWhere as unknown as ReturnType<typeof eq>);
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const productRows = await client
      .select({
        product: products,
        brand: {
          id: brands.id,
          name: brands.name,
          logo: brands.logo,
          siteUrl: brands.siteUrl,
          status: brands.status,
          featured: brands.featured,
        },
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(whereClause)
      .orderBy(...(productCursor.orderBy as unknown as ReturnType<typeof asc>[]))
      .limit(limit + 1);

    const hasNextPage = productRows.length > limit;
    const pageRows = hasNextPage ? productRows.slice(0, limit) : productRows;

    const lastRow = pageRows[pageRows.length - 1]?.product;
    const nextCursor =
      hasNextPage && lastRow
        ? productCursor.serialize({
            id: lastRow.id,
            [sortKey]: lastRow[sortKey],
          })
        : null;

    const items = await this.hydrateProducts(pageRows, client);
    return { items, limit, hasNextPage, nextCursor };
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
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const offset = (page - 1) * limit;

    const conditions = this.buildFilterConditions(query);
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Count query
    const [countResult] = await client
      .select({ total: count() })
      .from(products)
      .where(whereClause);

    const total = Number(countResult?.total || 0);

    // Sorting with deterministic id tiebreaker
    const { sortColumn, sortDirection } = this.resolveSortConfig(query);
    const sortOrder = sortDirection === 'ASC' ? asc : desc;

    const productRows = await client
      .select({
        product: products,
        brand: {
          id: brands.id,
          name: brands.name,
          logo: brands.logo,
          siteUrl: brands.siteUrl,
          status: brands.status,
          featured: brands.featured,
        },
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(whereClause)
      .orderBy(sortOrder(sortColumn), sortOrder(products.id))
      .limit(limit)
      .offset(offset);

    const items = await this.hydrateProducts(productRows, client);
    return { items, total, page, limit };
  }

  async findFeatured(
    query: QueryProductDto,
    tx?: DrizzleDB,
  ): Promise<{
    items: FeaturedProductItem[];
    total: number;
    page: number;
    limit: number;
  }> {
    const client = tx ?? this.db;
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));
    const offset = (page - 1) * limit;

    const whereClause = and(
      eq(products.status, 'ACTIVE'),
      eq(products.featured, true),
    );

    const [countResult] = await client
      .select({ total: count() })
      .from(products)
      .where(whereClause);

    const total = Number(countResult?.total || 0);
    if (total === 0) {
      return { items: [], total: 0, page, limit };
    }

    const rows = await client
      .select({
        id: products.id,
        title: products.title,
        slug: products.slug,
        description: products.description,
        brand: {
          id: brands.id,
          name: brands.name,
          logo: brands.logo,
        },
      })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(whereClause)
      .orderBy(desc(products.createdAt), desc(products.id))
      .limit(limit)
      .offset(offset);

    if (rows.length === 0) {
      return { items: [], total, page, limit };
    }

    const productIds = rows.map((row) => row.id);

    const [imageRows, variantRows] = await Promise.all([
      client
        .select({
          productId: productImages.productId,
          url: productImages.url,
          altText: productImages.altText,
          isThumbnail: productImages.isThumbnail,
          position: productImages.position,
        })
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(desc(productImages.isThumbnail), asc(productImages.position)),
      client
        .select({
          productId: productVariants.productId,
          regularPrice: price.regularPrice,
          compareAtPrice: price.compareAtPrice,
          variantId: productVariants.id,
        })
        .from(productVariants)
        .innerJoin(price, eq(productVariants.priceId, price.id))
        .where(inArray(productVariants.productId, productIds))
        .orderBy(asc(productVariants.id)),
    ]);

    const thumbnailByProductId = new Map<
      number,
      { url: string; altText: string | null }
    >();
    for (const img of imageRows) {
      if (!thumbnailByProductId.has(img.productId)) {
        thumbnailByProductId.set(img.productId, {
          url: img.url,
          altText: img.altText ?? null,
        });
      }
    }

    const priceByProductId = new Map<
      number,
      { price: number | null; compareAtPrice: number | null }
    >();
    for (const variant of variantRows) {
      if (!priceByProductId.has(variant.productId)) {
        const parsedPrice = Number(variant.regularPrice);
        const parsedCompare =
          variant.compareAtPrice !== null && variant.compareAtPrice !== undefined
            ? Number(variant.compareAtPrice)
            : null;
        priceByProductId.set(variant.productId, {
          price: Number.isFinite(parsedPrice) ? parsedPrice : null,
          compareAtPrice:
            parsedCompare !== null && Number.isFinite(parsedCompare)
              ? parsedCompare
              : null,
        });
      }
    }

    const items: FeaturedProductItem[] = rows.map((row) => {
      const thumb = thumbnailByProductId.get(row.id) ?? null;
      const pricing = priceByProductId.get(row.id) ?? {
        price: null,
        compareAtPrice: null,
      };
      return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        description: row.description ?? null,
        thumbnail: thumb?.url ?? null,
        thumbnailAlt: thumb?.altText ?? null,
        price: pricing.price,
        compareAtPrice: pricing.compareAtPrice,
        brand: row.brand?.id ? row.brand : null,
      };
    });

    return { items, total, page, limit };
  }

  async findById(id: number, tx?: DrizzleDB): Promise<ProductDetail | null> {
    const client = tx ?? this.db;

    const rows = await client
      .select({
        product: products,
        brand: {
          id: brands.id,
          name: brands.name,
          logo: brands.logo,
          siteUrl: brands.siteUrl,
          status: brands.status,
          featured: brands.featured,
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

    const productTypeRow = row.product.productTypeId
      ? (
          await client
            .select()
            .from(productTypes)
            .where(eq(productTypes.id, row.product.productTypeId))
            .limit(1)
        )[0] ?? null
      : null;

    return {
      ...row.product,
      brand: row.brand?.id ? row.brand : null,
      productTypeRef: productTypeRow,
      variants,
      images,
      category: catRow?.category || null,
      collections: colRows.map((c) => c.collection),
      tags: tagRows.map((t) => t.tag),
      options: this.getProductOptions(variants),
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
          logo: brands.logo,
          siteUrl: brands.siteUrl,
          status: brands.status,
          featured: brands.featured,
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
      brand: row.brand?.id
        ? row.brand
        : null,
      variants,
      images,
      category: catRow?.category || null,
      collections: colRows.map((c) => c.collection),
      options: this.getProductOptions(variants),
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
    productId: number,
    rawTags: string[],
    tx: DrizzleDB,
  ): Promise<TagList[]> {
    const positiveIntRegex = /^[1-9]\d*$/;

    const tagIds: number[] = [];
    const normalizedValues: string[] = [];

    for (const raw of rawTags) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      if (positiveIntRegex.test(trimmed)) {
        const numericId = Number(trimmed);
        if (Number.isSafeInteger(numericId)) {
          tagIds.push(numericId);
        } else {
          normalizedValues.push(trimmed);
        }
      } else {
        normalizedValues.push(trimmed);
      }
    }

    const uniqueIds = Array.from(new Set(tagIds));
    const uniqueValues = Array.from(
      new Map(normalizedValues.map((value) => [value.toLowerCase(), value])).values(),
    );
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
        .where(sql`lower(${tagList.value}) in (${sql.join(uniqueValues.map((value) => sql`lower(${value})`), sql`, `)})`);
      const existingByNormalizedValue = new Set<string>();
      for (const existingTag of existingByValue) {
        const normalized = existingTag.value.toLowerCase();
        if (!existingByNormalizedValue.has(normalized)) {
          resolvedTags.push(existingTag);
          existingByNormalizedValue.add(normalized);
        }
      }

      const missingValues = uniqueValues.filter((v) => !existingByNormalizedValue.has(v.toLowerCase()));

      if (missingValues.length > 0) {
        await tx
          .insert(tagList)
          .values(missingValues.map((value) => ({ value })))
          .onConflictDoNothing({ target: tagList.value });

        const insertedOrExisting = await tx
          .select()
          .from(tagList)
          .where(sql`lower(${tagList.value}) in (${sql.join(missingValues.map((value) => sql`lower(${value})`), sql`, `)})`);
        for (const item of insertedOrExisting) {
          if (!existingByNormalizedValue.has(item.value.toLowerCase())) {
            resolvedTags.push(item);
            existingByNormalizedValue.add(item.value.toLowerCase());
          }
        }
      }
    }

    const targetTagMap = new Map<number, TagList>();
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

  private async syncVariantOptions(
    variantId: number,
    optionValues: Array<{ name: string; value: string }>,
    tx: DrizzleDB,
  ): Promise<void> {
    await tx
      .delete(productVariantAttributeValues)
      .where(
        eq(productVariantAttributeValues.productVariantId, variantId),
      );

    for (const option of optionValues) {
      const name = option.name.trim();
      const value = option.value.trim();
      if (!name || !value) continue;

      let [attribute] = await tx
        .select()
        .from(variantAttributes)
        .where(eq(variantAttributes.name, name))
        .limit(1);
      if (!attribute) {
        [attribute] = await tx
          .insert(variantAttributes)
          .values({ name })
          .returning();
      }

      let [attributeValue] = await tx
        .select()
        .from(variantAttributeValues)
        .where(
          and(
            eq(variantAttributeValues.attributeId, attribute.id),
            eq(variantAttributeValues.value, value),
          ),
        )
        .limit(1);
      if (!attributeValue) {
        [attributeValue] = await tx
          .insert(variantAttributeValues)
          .values({ attributeId: attribute.id, value })
          .returning();
      }

      await tx.insert(productVariantAttributeValues).values({
        productVariantId: variantId,
        attributeValueId: attributeValue.id,
      });
    }
  }

  private async saveVariantInventory(
    variantId: number,
    input: CreateProductVariantDto,
    tx: DrizzleDB,
    existingInventory?: (typeof inventory.$inferSelect)[],
    createIfMissing = false,
  ): Promise<void> {
    const onHand = input.onHand ?? input.quantity;
    if (onHand === undefined) return;

    const [existing] = existingInventory ?? (await tx
      .select()
      .from(inventory)
      .where(eq(inventory.variantId, variantId))
      .limit(1));
    const locationId = input.locationId ?? existing?.locationId;
    if (!locationId) {
      if (!createIfMissing) return;
      let [location] = await tx.select().from(locations).limit(1);
      if (!location) {
        const [created] = await tx
          .insert(locations)
          .values({
            id: DEFAULT_LOCATION_ID,
            locationName: DEFAULT_LOCATION_ID,
          })
          .onConflictDoNothing()
          .returning();
        location = created ?? (await tx.select().from(locations).limit(1))[0];
      }
      if (!location) {
        throw new BadRequestException(
          'An inventory location must exist before saving product inventory',
        );
      }
      await tx.insert(inventory).values({
        variantId,
        locationId: location.id,
        onHand,
        available: Math.max(0, onHand - (existing?.committed ?? 0) - (existing?.unavailable ?? 0)),
        committed: existing?.committed ?? 0,
        unavailable: existing?.unavailable ?? 0,
      });
      return;
    }

    const available = Math.max(
      0,
      onHand - (existing?.committed ?? 0) - (existing?.unavailable ?? 0),
    );
    if (existing && existing.locationId === locationId) {
      await tx
        .update(inventory)
        .set({ onHand, available })
        .where(eq(inventory.id, existing.id));
      return;
    }

    await tx
      .insert(inventory)
      .values({
        variantId,
        locationId,
        onHand,
        available,
        committed: 0,
        unavailable: 0,
      })
      .onConflictDoUpdate({
        target: [inventory.variantId, inventory.locationId],
        set: { onHand, available },
      });
  }

  private async syncVariantUnitPrice(
    priceId: string,
    value: CreateProductVariantDto['unitPrice'],
    tx: DrizzleDB,
  ): Promise<void> {
    if (value === undefined) return;
    if (value === null) {
      await tx.delete(unitPrice).where(eq(unitPrice.priceId, priceId));
      return;
    }

    const [unitRow] = await tx
      .select()
      .from(unit)
      .where(eq(unit.name, value.unit))
      .limit(1);
    if (!unitRow) {
      throw new NotFoundException(`Unit '${value.unit}' not found`);
    }
    const [subUnitRow] = await tx
      .select()
      .from(subUnit)
      .where(
        and(eq(subUnit.unitId, unitRow.id), eq(subUnit.name, value.subUnit)),
      )
      .limit(1);
    if (!subUnitRow) {
      throw new NotFoundException(
        `Sub-unit '${value.subUnit}' not found for unit '${value.unit}'`,
      );
    }

    const values = {
      totalAmount: String(value.totalAmount),
      baseMeasureAmount: String(value.baseMeasureAmount),
      unitId: unitRow.id,
      subUnitId: subUnitRow.id,
    };
    const [existing] = await tx
      .select()
      .from(unitPrice)
      .where(eq(unitPrice.priceId, priceId))
      .limit(1);
    if (existing) {
      await tx.update(unitPrice).set(values).where(eq(unitPrice.id, existing.id));
    } else {
      await tx.insert(unitPrice).values({ ...values, priceId });
    }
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
        const variantSkuToId = new Map<string, number>();

        const effectiveVariants: CreateProductVariantDto[] =
          variantsData && variantsData.length > 0
            ? variantsData
            : [
                {                  
                  price: 0,
                  quantity: 0,
                  taxAmount: 0,
                },
              ];

        const variantInserts = [];
        for (const v of effectiveVariants) {
          const [sellingPrice] = await tx
            .insert(price)
            .values({
              regularPrice: String(v.price),
              compareAtPrice:
                v.compareAtPrice == null ? null : String(v.compareAtPrice),
              type: 'VARIANT',
            })
            .returning({ id: price.id });
          variantInserts.push({
            productId: createdProduct.id,
            sku: v.sku?.trim() || null,
            barcode: v.barcode?.trim() || null,
            priceId: sellingPrice.id,
            quantity: v.quantity ?? 0,
          });
        }

        createdVariants = await tx
          .insert(productVariants)
          .values(variantInserts)
          .returning();

        for (let index = 0; index < createdVariants.length; index++) {
          const input = effectiveVariants[index];
          await tx.insert(productCosting).values({
            priceId: createdVariants[index].priceId!,
            taxAmount: String(input.taxAmount ?? 0),
            productVariantId: createdVariants[index].id,
          });
          await this.syncVariantUnitPrice(
            createdVariants[index].priceId!,
            input.unitPrice,
            tx as unknown as DrizzleDB,
          );
          await this.saveVariantInventory(
            createdVariants[index].id,
            input,
            tx as unknown as DrizzleDB,
            [],
            true,
          );
          if (input.optionValues?.length) {
            await this.syncVariantOptions(
              createdVariants[index].id,
              input.optionValues,
              tx as unknown as DrizzleDB,
            );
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
            if (cv.sku) variantSkuToId.set(cv.sku, cv.id);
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
              logo: brands.logo,
              siteUrl: brands.siteUrl,
              status: brands.status,
              featured: brands.featured,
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

        const responseVariants = await this.loadVariants(
          createdProduct.id,
          tx as unknown as DrizzleDB,
        );
        return {
          ...createdProduct,
          brand: brandData,
          variants: responseVariants,
          options: this.getProductOptions(responseVariants),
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
    id: number,
    productData: Partial<NewProduct>,
    variantsData?: CreateProductVariantDto[],
    imagesData?: CreateProductImageDto[],
    tags?: string[],
    categoryId?: string | null,
    collectionIds?: string[],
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
        const existingById = new Map(existingVariants.map((variant) => [variant.id, variant]));
        const existingBySku = new Map(
          existingVariants
            .filter((variant) => variant.sku !== null)
            .map((variant) => [variant.sku!.toLowerCase(), variant]),
        );
        const retainedIds = new Set<number>();

        for (const input of variantsData) {
          const current =
            (input.id ? existingById.get(input.id) : undefined) ??
            (input.sku
              ? existingBySku.get(input.sku.trim().toLowerCase())
              : undefined);
          if (current) {
            retainedIds.add(current.id);
            await tx
              .update(price)
              .set({
                regularPrice: String(input.price),
                ...(input.compareAtPrice !== undefined
                  ? {
                      compareAtPrice:
                        input.compareAtPrice === null
                          ? null
                          : String(input.compareAtPrice),
                    }
                  : {}),
                type: 'VARIANT',
              })
              .where(eq(price.id, current.priceId));
            await tx
              .update(productVariants)
              .set({
                ...(input.sku !== undefined
                  ? { sku: input.sku?.trim() || null }
                  : {}),
                ...(input.barcode !== undefined
                  ? { barcode: input.barcode?.trim() || null }
                  : {}),
                ...(input.quantity !== undefined
                  ? { quantity: input.quantity }
                  : {}),
              })
              .where(eq(productVariants.id, current.id));

            const [existingCosting] = await tx
              .select()
              .from(productCosting)
              .where(eq(productCosting.productVariantId, current.id))
              .limit(1);
            if (
              existingCosting &&
              input.taxAmount !== undefined
            ) {
              await tx
                .update(productCosting)
                .set({
                  priceId: current.priceId,
                  taxAmount: String(input.taxAmount),
                })
                .where(eq(productCosting.id, existingCosting.id));
            } else if (
              !existingCosting &&
              input.taxAmount !== undefined
            ) {
              await tx.insert(productCosting).values({
                priceId: current.priceId,
                taxAmount: String(input.taxAmount),
                productVariantId: current.id,
              });
            }
            await this.saveVariantInventory(
              current.id,
              input,
              tx as unknown as DrizzleDB,
            );
            if (input.optionValues !== undefined) {
              await this.syncVariantOptions(
                current.id,
                input.optionValues,
                tx as unknown as DrizzleDB,
              );
            }
            await this.syncVariantUnitPrice(
              current.priceId!,
              input.unitPrice,
              tx as unknown as DrizzleDB,
            );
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
              compareAtPrice:
                input.compareAtPrice != null
                  ? String(input.compareAtPrice)
                  : null,
              type: 'VARIANT',
            })
            .returning({ id: price.id });
          const [createdVariant] = await tx
            .insert(productVariants)
            .values({
              productId: id,
              sku: input.sku?.trim() || null,
              barcode: input.barcode?.trim() || null,
              priceId: sellingPrice.id,
              quantity: input.quantity ?? 0,
            })
            .returning();
          retainedIds.add(createdVariant.id);
          await this.saveVariantInventory(
            createdVariant.id,
            input,
            tx as unknown as DrizzleDB,
            [],
            true,
          );
          await this.syncVariantUnitPrice(
            sellingPrice.id,
            input.unitPrice,
            tx as unknown as DrizzleDB,
          );
          if (input.optionValues?.length) {
            await this.syncVariantOptions(
              createdVariant.id,
              input.optionValues,
              tx as unknown as DrizzleDB,
            );
          }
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

      if (categoryId !== undefined) {
        await tx.delete(setCategory).where(eq(setCategory.productId, id));
        if (categoryId) {
          await tx.insert(setCategory).values({ productId: id, categoryId });
        }
      }

      if (collectionIds !== undefined) {
        await tx
          .delete(collectionProducts)
          .where(eq(collectionProducts.productId, id));
        const uniqueCollectionIds = Array.from(new Set(collectionIds));
        if (uniqueCollectionIds.length > 0) {
          await tx.insert(collectionProducts).values(
            uniqueCollectionIds.map((collectionId) => ({
              productId: id,
              collectionId,
            })),
          );
        }
      }

      return this.findById(id, tx as any);
    });
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id });
    return result.length > 0;
  }
}
