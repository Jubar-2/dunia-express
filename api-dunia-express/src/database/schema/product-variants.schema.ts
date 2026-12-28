import {
  bigint,
  index,
  integer,
  numeric,
  pgTable,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { products } from './products.schema.js';
import { productVariantAttributeValues } from './product-variant-attribute-values.schema.js';
import { price } from './price.schema.js';
import { productCosting } from './product-costing.schema.js';
import { productVariantImage } from './product-variant-image.schema.js';
import { inventory } from './inventory.schema.js';
import { collectionVariants } from './collection-variants.schema.js';

export const productVariants = pgTable(
  'product_variants',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
    productId: bigint('product_id', { mode: 'number' })
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sku: varchar('sku', { length: 100 }).unique(),
    barcode: varchar('barcode', { length: 100 }),
    priceId: uuid('price_id')
      .notNull()
      .references(() => price.id, { onDelete: 'restrict' }),
    quantity: integer('quantity').default(0).notNull(),
  },
  (t) => [
    index('product_variants_product_id_idx').on(t.productId),
    index('product_variants_sku_idx').on(t.sku),
    index('product_variants_barcode_idx').on(t.barcode),
    index('product_variants_price_id_idx').on(t.priceId),
  ],
);

export const productVariantsRelations = relations(
  productVariants,
  ({ one, many }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
    price: one(price, {
      fields: [productVariants.priceId],
      references: [price.id],
    }),
    costing: one(productCosting),
    image: one(productVariantImage),
    inventory: many(inventory),
    attributeValues: many(productVariantAttributeValues),
    collectionVariants: many(collectionVariants),
  }),
);

export type ProductVariant = typeof productVariants.$inferSelect;
export type NewProductVariant = typeof productVariants.$inferInsert;
