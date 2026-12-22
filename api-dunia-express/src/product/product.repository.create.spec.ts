import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductRepository } from './product.repository.js';
import { DEFAULT_LOCATION_ID, inventory, locations, price, productCosting, productImages, productVariantImage, productVariants, products } from '../database/schema/index.js';

describe('ProductRepository.create variant records', () => {
  const locationId = 'f7a6b5c4-d3e2-41a0-9b8c-7d6e5f4a3210';
  let repository: ProductRepository;
  let inserts: Array<{ table: unknown; values: any[] }>;
  let db: any;

  beforeEach(() => {
    inserts = [];
    const product = { id: 'product-1', userId: 'user-1', title: 'Test', slug: 'test', brandId: null };
    const createdVariants: any[] = [];
    let priceNumber = 0;
    let variantNumber = 0;
    const tx: any = {
      insert: (table: unknown) => ({
        values: (values: any) => {
          const rows = Array.isArray(values) ? values : [values];
          inserts.push({ table, values: rows });
          return {
            returning: async () => {
              if (table === products) return [product];
              if (table === price) return [{ id: `price-${++priceNumber}` }];
              if (table === productVariants) {
                const variants = rows.map((row) => ({ id: `variant-${++variantNumber}`, ...row }));
                createdVariants.push(...variants);
                return variants;
              }
              return rows;
            },
          };
        },
      }),
      select: () => ({
        from: (table: unknown) => {
          if (table === locations) return { limit: async () => [{ id: locationId }] };
          const query: any = {
            leftJoin: () => query,
            innerJoin: () => query,
            where: async () => createdVariants.map((variant) => ({
              variant,
              price: '25.00',
              image: null,
            })),
          };
          return query;
        },
      }),
    };
    db = { transaction: vi.fn((callback: (tx: any) => unknown) => callback(tx)) };
    repository = new ProductRepository(db);
  });

  const createProduct = (variants?: any[]) => repository.create(
    { userId: 'user-1', title: 'Test', slug: 'test' },
    variants,
    [{ url: 'https://example.test/product.png' } as any],
  );

  it('creates a default variant and its own inventory, price, costing, and product image', async () => {
    const result = await createProduct();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(result.variants).toHaveLength(1);
    const variantInsert = inserts.find((entry) => entry.table === productVariants);
    expect(variantInsert?.values).toHaveLength(1);
    expect(variantInsert?.values[0].sku).toBeNull();
    expect(inserts.filter((entry) => entry.table === inventory)).toEqual([
      { table: inventory, values: [expect.objectContaining({ variantId: 'variant-1', locationId, onHand: 0 })] },
    ]);
    expect(inserts.filter((entry) => entry.table === price)).toHaveLength(1);
    expect(inserts.filter((entry) => entry.table === productCosting)).toHaveLength(1);
    expect(inserts.filter((entry) => entry.table === productVariantImage)).toHaveLength(0);
    expect(inserts.filter((entry) => entry.table === productImages)).toHaveLength(1);
  });

  it('creates independent inventory, price, and costing records for every submitted variant', async () => {
    await createProduct([
      { sku: 'SMALL', price: 10, quantity: 2, taxAmount: 1 },
      { sku: 'MEDIUM', price: 12, quantity: 3, taxAmount: 1.2 },
      { sku: 'LARGE', price: 14, quantity: 4, taxAmount: 1.4, image: 'https://example.test/large.png' },
    ]);

    expect(
      inserts
        .filter((entry) => entry.table === productVariants)
        .flatMap((entry) => entry.values),
    ).toHaveLength(3);
    expect(inserts.filter((entry) => entry.table === inventory)).toHaveLength(3);
    expect(inserts.filter((entry) => entry.table === price)).toHaveLength(3);
    expect(inserts.filter((entry) => entry.table === productCosting)).toHaveLength(3);
    expect(inserts.filter((entry) => entry.table === productVariantImage)).toHaveLength(1);
    expect(inserts.filter((entry) => entry.table === inventory).map((entry) => entry.values[0].variantId)).toEqual([
      'variant-1', 'variant-2', 'variant-3',
    ]);
  });

  it('creates a default location automatically when none exists before saving inventory', async () => {
    const localInserts: Array<{ table: unknown; values: any[] }> = [];
    const createdVariants: any[] = [];
    let hasDefaultLocation = false;
    db.transaction.mockImplementationOnce(async (callback: (tx: any) => unknown) => {
      const tx: any = {
        insert: (table: unknown) => ({
          values: (values: any) => {
            const rows = Array.isArray(values) ? values : [values];
            localInserts.push({ table, values: rows });
            const returnRows = async () => {
              if (table === products) return [{ id: 'product-1', ...rows[0] }];
              if (table === price) return [{ id: 'price-1' }];
              if (table === productVariants) {
                const variants = rows.map((row) => ({ id: 'variant-1', ...row }));
                createdVariants.push(...variants);
                return variants;
              }
              if (table === locations) {
                hasDefaultLocation = true;
                return rows;
              }
              return rows;
            };
            return {
              returning: returnRows,
              onConflictDoNothing: () => ({ returning: returnRows }),
            };
          },
        }),
        select: () => ({
          from: (table: unknown) => {
            if (table === locations) {
              return {
                limit: async () =>
                  hasDefaultLocation
                    ? [{ id: DEFAULT_LOCATION_ID, locationName: DEFAULT_LOCATION_ID }]
                    : [],
              };
            }
            const query: any = {
              leftJoin: () => query,
              innerJoin: () => query,
              where: async () =>
                createdVariants.map((variant) => ({
                  variant,
                  price: '25.00',
                  image: null,
                })),
            };
            return query;
          },
        }),
      };
      return callback(tx);
    });

    const result = await createProduct();

    expect(result.variants).toHaveLength(1);
    expect(localInserts.filter((entry) => entry.table === locations)).toEqual([
      {
        table: locations,
        values: [{ id: DEFAULT_LOCATION_ID, locationName: DEFAULT_LOCATION_ID }],
      },
    ]);
    expect(localInserts.filter((entry) => entry.table === inventory)).toEqual([
      {
        table: inventory,
        values: [
          expect.objectContaining({
            variantId: 'variant-1',
            locationId: DEFAULT_LOCATION_ID,
            onHand: 0,
          }),
        ],
      },
    ]);
  });
});
