import { Inject, Injectable } from '@nestjs/common';
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  ne,
  sql,
  type SQL,
} from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  brands,
  products,
  type Brand,
  type BrandStatus,
  type NewBrand,
} from '../database/schema/index.js';
import { QueryBrandDto } from './dto/query-brand.dto.js';

export interface BrandListItem extends Brand {
  productsCount: number;
}

export interface BrandOptionItem {
  id: string;
  name: string;
  logo: string | null;
  status: BrandStatus;
  featured: Brand['featured'];
  productsCount: number;
}

export interface PaginatedBrandsResult {
  items: BrandListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class BrandsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  private buildWhereClause(query?: QueryBrandDto): SQL | undefined {
    const conditions: SQL[] = [];

    if (query?.status !== undefined) {
      conditions.push(eq(brands.status, query.status));
    }

    if (query?.featured !== undefined) {
      conditions.push(eq(brands.featured, query.featured));
    }

    if (query?.search && query.search.trim()) {
      const term = `%${query.search.trim()}%`;
      conditions.push(ilike(brands.name, term));
    }

    return conditions.length > 0 ? and(...conditions) : undefined;
  }

  private buildOrderBy(query?: QueryBrandDto) {
    const direction = query?.sortOrder === 'desc' ? desc : asc;
    switch (query?.sortBy) {
      case 'status':
        return [direction(brands.status), asc(brands.name)];
      case 'featured':
        return [direction(brands.featured), asc(brands.name)];
      case 'createdAt':
        return [direction(brands.createdAt), asc(brands.id)];
      case 'updatedAt':
        return [direction(brands.updatedAt), asc(brands.id)];
      case 'name':
      default:
        return [direction(brands.name), asc(brands.id)];
    }
  }

  private async attachProductCounts(
    rows: Brand[],
    client: DrizzleDB,
  ): Promise<BrandListItem[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const counts = await client
      .select({
        brandId: products.brandId,
        total: count(),
      })
      .from(products)
      .where(inArray(products.brandId, ids))
      .groupBy(products.brandId);

    const countMap = new Map<string, number>();
    for (const row of counts) {
      if (row.brandId) {
        countMap.set(row.brandId, Number(row.total) || 0);
      }
    }

    return rows.map((row) => ({
      ...row,
      productsCount: countMap.get(row.id) ?? 0,
    }));
  }

  async findAllBrands(
    query?: QueryBrandDto,
    tx?: DrizzleDB,
  ): Promise<PaginatedBrandsResult> {
    const client = tx ?? this.db;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query?.limit) || 10));
    const offset = (page - 1) * limit;
    const whereClause = this.buildWhereClause(query);

    const [countResult] = await client
      .select({ total: count() })
      .from(brands)
      .where(whereClause);

    const total = Number(countResult?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    if (query?.sortBy === 'productsCount') {
      const allRows = await client
        .select()
        .from(brands)
        .where(whereClause)
        .orderBy(asc(brands.name));
      const enriched = await this.attachProductCounts(allRows, client);
      const mult = query.sortOrder === 'desc' ? -1 : 1;
      enriched.sort((a, b) => (a.productsCount - b.productsCount) * mult);
      return {
        items: enriched.slice(offset, offset + limit),
        meta: { total, page, limit, totalPages },
      };
    }

    const rows = await client
      .select()
      .from(brands)
      .where(whereClause)
      .orderBy(...this.buildOrderBy(query))
      .limit(limit)
      .offset(offset);

    const items = await this.attachProductCounts(rows, client);
    return {
      items,
      meta: { total, page, limit, totalPages },
    };
  }

  async findBrandOptions(
    status?: BrandStatus,
    search?: string,
    tx?: DrizzleDB,
  ): Promise<BrandOptionItem[]> {
    const client = tx ?? this.db;
    const conditions: SQL[] = [];
    if (status) {
      conditions.push(eq(brands.status, status));
    }
    if (search && search.trim()) {
      conditions.push(ilike(brands.name, `%${search.trim()}%`));
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await client
      .select()
      .from(brands)
      .where(whereClause)
      .orderBy(asc(brands.name));

    const enriched = await this.attachProductCounts(rows, client);
    return enriched.map((item) => ({
      id: item.id,
      name: item.name,
      logo: item.logo,
      status: item.status,
      featured: item.featured,
      productsCount: item.productsCount,
    }));
  }

  async findBrandById(
    id: string,
    tx?: DrizzleDB,
  ): Promise<BrandListItem | null> {
    const client = tx ?? this.db;
    const [found] = await client
      .select()
      .from(brands)
      .where(eq(brands.id, id))
      .limit(1);

    if (!found) return null;
    const [enriched] = await this.attachProductCounts([found], client);
    return enriched ?? null;
  }

  async findBrandByName(
    name: string,
    excludeId?: string,
    tx?: DrizzleDB,
  ): Promise<Brand | null> {
    const client = tx ?? this.db;
    const normalized = name.trim();
    if (!normalized) return null;

    const conditions: SQL[] = [
      sql`LOWER(TRIM(${brands.name})) = LOWER(${normalized})`,
    ];
    if (excludeId) {
      conditions.push(ne(brands.id, excludeId));
    }

    const [found] = await client
      .select()
      .from(brands)
      .where(and(...conditions))
      .limit(1);

    return found ?? null;
  }

  async createBrand(data: NewBrand, tx?: DrizzleDB): Promise<BrandListItem> {
    const client = tx ?? this.db;
    const [created] = await client.insert(brands).values(data).returning();
    return {
      ...created,
      productsCount: 0,
    };
  }

  async updateBrand(
    id: string,
    data: Partial<NewBrand>,
    tx?: DrizzleDB,
  ): Promise<BrandListItem | null> {
    const client = tx ?? this.db;
    const [updated] = await client
      .update(brands)
      .set(data)
      .where(eq(brands.id, id))
      .returning();

    if (!updated) return null;
    const [enriched] = await this.attachProductCounts([updated], client);
    return enriched ?? null;
  }

  async deleteBrand(id: string, tx?: DrizzleDB): Promise<boolean> {
    const client = tx ?? this.db;
    const result = await client
      .delete(brands)
      .where(eq(brands.id, id))
      .returning({ id: brands.id });

    return result.length > 0;
  }
}
