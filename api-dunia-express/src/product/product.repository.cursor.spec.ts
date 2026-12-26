import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductRepository } from './product.repository.js';
import type { DrizzleDB } from '../database/database.constants.js';

function createMockProductRow(id: string, createdAt: Date, title = 'Item') {
  return {
    product: {
      id,
      userId: '00000000-0000-4000-8000-000000000001',
      title,
      slug: `slug-${id}`,
      description: null,
      status: 'ACTIVE' as const,
      productType: 'PHYSICAL' as const,
      brandId: null,
      metaTitle: null,
      metaDescription: null,
      metaKeywords: null,
      canonicalUrl: null,
      ogTitle: null,
      ogDescription: null,
      ogImage: null,
      createdAt,
      updatedAt: createdAt,
    },
    brand: null,
  };
}

function makeDbMock(productRows: ReturnType<typeof createMockProductRow>[]) {
  let callIndex = 0;
  const captured: {
    limit?: number;
    where?: unknown;
    orderBy?: unknown[];
    selectCount: number;
  } = { selectCount: 0 };

  const db = {
    select: vi.fn(() => {
      captured.selectCount += 1;
      const current = callIndex++;
      const chain = {
        from: vi.fn(() => chain),
        leftJoin: vi.fn(() => chain),
        innerJoin: vi.fn(() => chain),
        where: vi.fn((w: unknown) => {
          if (current === 0) captured.where = w;
          return chain;
        }),
        orderBy: vi.fn((...args: unknown[]) => {
          if (current === 0) captured.orderBy = args;
          return current === 0 ? chain : Promise.resolve([]);
        }),
        limit: vi.fn((n: number) => {
          if (current === 0) captured.limit = n;
          return Promise.resolve(productRows);
        }),
        then: (resolve: (v: unknown[]) => void) =>
          Promise.resolve([]).then(resolve),
      };
      return chain;
    }),
  };

  return { db: db as unknown as DrizzleDB, captured };
}

describe('ProductRepository.findAllCursor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns empty data when no products match and runs no COUNT query', async () => {
    const { db, captured } = makeDbMock([]);
    const repo = new ProductRepository(db);

    const result = await repo.findAllCursor({});

    expect(result).toEqual({
      items: [],
      limit: 20,
      hasNextPage: false,
      nextCursor: null,
    });
    expect(captured.limit).toBe(21); // default 20 + 1
    expect(captured.selectCount).toBe(1); // no hydration or count queries
  });

  it('returns nextCursor and hasNextPage when more than limit rows exist', async () => {
    const sameTimestamp = new Date('2026-12-26T10:00:00.000Z');
    const rows = [
      createMockProductRow('33333333-3333-4333-8333-333333333333', sameTimestamp, 'P3'),
      createMockProductRow('22222222-2222-4222-8222-222222222222', sameTimestamp, 'P2'),
      createMockProductRow('11111111-1111-4111-8111-111111111111', sameTimestamp, 'P1'),
    ];
    const { db, captured } = makeDbMock(rows);
    const repo = new ProductRepository(db);

    const page1 = await repo.findAllCursor({ limit: 2 });

    expect(page1.limit).toBe(2);
    expect(page1.hasNextPage).toBe(true);
    expect(page1.items.map((i) => i.id)).toEqual([
      '33333333-3333-4333-8333-333333333333',
      '22222222-2222-4222-8222-222222222222',
    ]);
    expect(typeof page1.nextCursor).toBe('string');
    expect(page1.nextCursor?.length).toBeGreaterThan(10);
    expect(captured.limit).toBe(3); // limit + 1
    expect(captured.orderBy?.length).toBe(2); // createdAt + id tiebreaker

    // Next page with returned cursor should produce a where clause (no error, preserves duplicate timestamp tiebreaker)
    const { db: db2, captured: captured2 } = makeDbMock([rows[2]]);
    const repo2 = new ProductRepository(db2);
    const page2 = await repo2.findAllCursor({
      limit: 2,
      cursor: page1.nextCursor!,
      search: 'P',
      status: 'ACTIVE',
      brandId: '44444444-4444-4444-8444-444444444444',
      categoryId: '55555555-5555-4555-8555-555555555555',
    });

    expect(page2.hasNextPage).toBe(false);
    expect(page2.nextCursor).toBeNull();
    expect(page2.items.map((i) => i.id)).toEqual([
      '11111111-1111-4111-8111-111111111111',
    ]);
    expect(captured2.where).toBeDefined();
    // Ensure zero overlap between page1 and page2
    const page1Ids = new Set(page1.items.map((i) => i.id));
    expect(page2.items.some((i) => page1Ids.has(i.id))).toBe(false);
  });

  it('clamps limit to maximum of 100', async () => {
    const { db, captured } = makeDbMock([]);
    const repo = new ProductRepository(db);

    const result = await repo.findAllCursor({ limit: 500 });

    expect(result.limit).toBe(100);
    expect(captured.limit).toBe(101);
  });
});
