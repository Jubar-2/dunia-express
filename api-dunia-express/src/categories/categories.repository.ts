import { Inject, Injectable } from '@nestjs/common';
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  ne,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  categories,
  setCategory,
  type Category,
  type NewCategory,
} from '../database/schema/index.js';
import { QueryCategoryDto } from './dto/query-category.dto.js';

export interface CategoryListItem extends Category {
  label: string;
  productsCount: number;
  childrenCount: number;
}

export interface CategoryTreeItem extends CategoryListItem {
  children: CategoryTreeItem[];
}

export interface CategoryOptionItem {
  id: string;
  title: string;
  label: string;
  color: string | null;
  image: string | null;
  parentId: string | null;
  layer: number;
  productsCount: number;
  childrenCount: number;
}

export interface PaginatedCategoriesResult {
  items: CategoryListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class CategoriesRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  private buildWhereClause(query?: QueryCategoryDto): SQL | undefined {
    const conditions: SQL[] = [];

    if (query?.parentId !== undefined) {
      if (query.parentId === 'null' || query.parentId === '') {
        conditions.push(isNull(categories.parentId));
      } else {
        conditions.push(eq(categories.parentId, query.parentId));
      }
    }

    if (query?.search && query.search.trim()) {
      const term = `%${query.search.trim()}%`;
      conditions.push(
        or(
          ilike(categories.title, term),
          ilike(categories.color, term),
          sql`${categories.id}::text ILIKE ${term}`,
        )!,
      );
    }

    return conditions.length > 0 ? and(...conditions) : undefined;
  }

  private async attachCounts(
    rows: Category[],
    client: DrizzleDB,
  ): Promise<CategoryListItem[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);

    const [productCounts, childCounts] = await Promise.all([
      client
        .select({
          categoryId: setCategory.categoryId,
          total: count(),
        })
        .from(setCategory)
        .where(inArray(setCategory.categoryId, ids))
        .groupBy(setCategory.categoryId),
      client
        .select({
          parentId: categories.parentId,
          total: count(),
        })
        .from(categories)
        .where(inArray(categories.parentId, ids))
        .groupBy(categories.parentId),
    ]);

    const productCountMap = new Map<string, number>();
    for (const row of productCounts) {
      productCountMap.set(row.categoryId, Number(row.total) || 0);
    }

    const childCountMap = new Map<string, number>();
    for (const row of childCounts) {
      if (row.parentId) {
        childCountMap.set(row.parentId, Number(row.total) || 0);
      }
    }

    return rows.map((row) => ({
      ...row,
      label: row.title?.trim() || row.color?.trim() || row.id,
      productsCount: productCountMap.get(row.id) ?? 0,
      childrenCount: childCountMap.get(row.id) ?? 0,
    }));
  }

  private buildOrderBy(query?: QueryCategoryDto) {
    const direction = query?.sortOrder === 'desc' ? desc : asc;
    switch (query?.sortBy) {
      case 'title':
        return [direction(categories.title), asc(categories.id)];
      case 'color':
        return [direction(categories.color), asc(categories.title)];
      case 'layer':
        return [direction(categories.layer), asc(categories.title)];
      case 'id':
        return [direction(categories.id)];
      default:
        return [asc(categories.layer), asc(categories.title), asc(categories.id)];
    }
  }

  async findAllCategories(
    query?: QueryCategoryDto,
    tx?: DrizzleDB,
  ): Promise<CategoryListItem[]> {
    const client = tx ?? this.db;
    const whereClause = this.buildWhereClause(query);

    const rows = await client
      .select()
      .from(categories)
      .where(whereClause)
      .orderBy(...this.buildOrderBy(query));

    const enriched = await this.attachCounts(rows, client);
    if (query?.sortBy === 'productsCount') {
      const mult = query.sortOrder === 'desc' ? -1 : 1;
      enriched.sort((a, b) => (a.productsCount - b.productsCount) * mult);
    }
    return enriched;
  }

  async findPaginatedCategories(
    query: QueryCategoryDto,
    tx?: DrizzleDB,
  ): Promise<PaginatedCategoriesResult> {
    const client = tx ?? this.db;
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));
    const offset = (page - 1) * limit;
    const whereClause = this.buildWhereClause(query);

    const [countResult] = await client
      .select({ total: count() })
      .from(categories)
      .where(whereClause);
    const total = Number(countResult?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    if (query.sortBy === 'productsCount') {
      const allRows = await this.findAllCategories(query, client);
      return {
        items: allRows.slice(offset, offset + limit),
        meta: { total, page, limit, totalPages },
      };
    }

    const rows = await client
      .select()
      .from(categories)
      .where(whereClause)
      .orderBy(...this.buildOrderBy(query))
      .limit(limit)
      .offset(offset);

    const items = await this.attachCounts(rows, client);
    return {
      items,
      meta: { total, page, limit, totalPages },
    };
  }

  async findCategoryOptions(
    search?: string,
    tx?: DrizzleDB,
  ): Promise<CategoryOptionItem[]> {
    const items = await this.findAllCategories(
      search
        ? { search, sortBy: 'layer', sortOrder: 'asc' }
        : { sortBy: 'layer', sortOrder: 'asc' },
      tx,
    );
    return items.map((item) => ({
      id: item.id,
      title: item.title,
      label: item.label,
      color: item.color,
      image: item.image,
      parentId: item.parentId,
      layer: item.layer,
      productsCount: item.productsCount,
      childrenCount: item.childrenCount,
    }));
  }

  async findCategoryById(
    id: string,
    tx?: DrizzleDB,
  ): Promise<CategoryListItem | null> {
    const client = tx ?? this.db;
    const [cat] = await client
      .select()
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    if (!cat) return null;
    const [enriched] = await this.attachCounts([cat], client);
    return enriched ?? null;
  }

  async findCategoryByTitle(
    title: string,
    excludeId?: string,
    tx?: DrizzleDB,
  ): Promise<Category | null> {
    const client = tx ?? this.db;
    const normalized = title.trim();
    if (!normalized) return null;

    const conditions: SQL[] = [
      sql`LOWER(TRIM(${categories.title})) = LOWER(${normalized})`,
    ];
    if (excludeId) {
      conditions.push(ne(categories.id, excludeId));
    }

    const [cat] = await client
      .select()
      .from(categories)
      .where(and(...conditions))
      .limit(1);

    return cat ?? null;
  }

  async findCategoriesByParentId(
    parentId: string,
    tx?: DrizzleDB,
  ): Promise<CategoryListItem[]> {
    const client = tx ?? this.db;
    const rows = await client
      .select()
      .from(categories)
      .where(eq(categories.parentId, parentId))
      .orderBy(asc(categories.title), asc(categories.id));

    return this.attachCounts(rows, client);
  }

  async createCategory(
    data: NewCategory,
    tx?: DrizzleDB,
  ): Promise<CategoryListItem> {
    const client = tx ?? this.db;
    const [created] = await client.insert(categories).values(data).returning();
    return {
      ...created,
      label: created.title?.trim() || created.color?.trim() || created.id,
      productsCount: 0,
      childrenCount: 0,
    };
  }

  async updateCategory(
    id: string,
    data: Partial<NewCategory>,
    tx?: DrizzleDB,
  ): Promise<CategoryListItem | null> {
    const run = async (client: DrizzleDB) => {
      const [updated] = await client
        .update(categories)
        .set(data)
        .where(eq(categories.id, id))
        .returning();

      if (!updated) return null;

      if (data.layer !== undefined) {
        await this.updateSubtreeLayers(id, data.layer, client);
      }

      const [enriched] = await this.attachCounts([updated], client);
      return enriched ?? null;
    };

    if (tx) return run(tx);
    return this.db.transaction(run);
  }

  /**
   * Recomputes `layer` for every descendant of `parentId` using BFS inside the active transaction.
   */
  async updateSubtreeLayers(
    parentId: string,
    parentLayer: number,
    tx?: DrizzleDB,
  ): Promise<void> {
    const client = tx ?? this.db;
    const queue: Array<{ id: string; layer: number }> = [
      { id: parentId, layer: parentLayer },
    ];
    const visited = new Set<string>([parentId]);

    while (queue.length > 0) {
      const current = queue.shift()!;
      const children = await client
        .select({ id: categories.id, layer: categories.layer })
        .from(categories)
        .where(eq(categories.parentId, current.id));

      for (const child of children) {
        if (visited.has(child.id)) continue;
        visited.add(child.id);
        const nextLayer = current.layer + 1;
        if (child.layer !== nextLayer) {
          await client
            .update(categories)
            .set({ layer: nextLayer })
            .where(eq(categories.id, child.id));
        }
        queue.push({ id: child.id, layer: nextLayer });
      }
    }
  }

  async deleteCategory(id: string, tx?: DrizzleDB): Promise<boolean> {
    const client = tx ?? this.db;
    const result = await client
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });

    return result.length > 0;
  }

  async isDescendantOf(
    candidateDescendantId: string,
    ancestorId: string,
    tx?: DrizzleDB,
  ): Promise<boolean> {
    if (candidateDescendantId === ancestorId) {
      return true;
    }

    const client = tx ?? this.db;
    let currentParentId: string | null = candidateDescendantId;
    const visited = new Set<string>();

    while (currentParentId) {
      if (currentParentId === ancestorId) {
        return true;
      }
      if (visited.has(currentParentId)) {
        return true;
      }
      visited.add(currentParentId);

      const [record] = await client
        .select({ id: categories.id, parentId: categories.parentId })
        .from(categories)
        .where(eq(categories.id, currentParentId))
        .limit(1);

      currentParentId = record?.parentId ?? null;
    }

    return false;
  }
}
