import {
  bigint,
  integer,
  numeric,
  pgTable,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { price } from './price.schema.js';
import { productVariants } from './product-variants.schema.js';

export const productCosting = pgTable('product_costing', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  priceId: uuid('price_id')
    .notNull()
    .references(() => price.id, { onDelete: 'restrict' }),
  taxAmount: numeric('tax_amount', { precision: 12, scale: 2 })
    .default('0.00')
    .notNull(),
  productVariantId: bigint('product_variant_id', { mode: 'number' })
    .notNull()
    .unique()
    .references(() => productVariants.id, { onDelete: 'cascade' }),
});

export const productCostingRelations = relations(productCosting, ({ one }) => ({
  price: one(price, {
    fields: [productCosting.priceId],
    references: [price.id],
  }),
  productVariant: one(productVariants, {
    fields: [productCosting.productVariantId],
    references: [productVariants.id],
  }),
}));

export type ProductCosting = typeof productCosting.$inferSelect;
export type NewProductCosting = typeof productCosting.$inferInsert;
