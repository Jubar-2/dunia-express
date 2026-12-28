import { relations } from 'drizzle-orm/_relations';
import { bigint, index, integer, pgTable, uuid } from 'drizzle-orm/pg-core';
import { collections } from './collections.schema.js';
import { discountTargetGroupEnum } from './discount-enums.schema.js';
import { discounts } from './discounts.schema.js';
import { products } from './products.schema.js';
import { productVariants } from './product-variants.schema.js';

export const discountTargets = pgTable(
  'discount_targets',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    discountId: uuid('discount_id')
      .notNull()
      .references(() => discounts.id, { onDelete: 'cascade' }),
    targetGroup: discountTargetGroupEnum('target_group').notNull(),
    productId: bigint('product_id', { mode: 'number' }).references(() => products.id, {
      onDelete: 'cascade',
    }),
    variantId: bigint('variant_id', { mode: 'number' }).references(() => productVariants.id, {
      onDelete: 'cascade',
    }),
    collectionId: uuid('collection_id').references(() => collections.id, {
      onDelete: 'cascade',
    }),
  },
  (t) => [
    index('discount_targets_discount_id_idx').on(t.discountId),
    index('discount_targets_product_id_idx').on(t.productId),
    index('discount_targets_variant_id_idx').on(t.variantId),
    index('discount_targets_collection_id_idx').on(t.collectionId),
  ],
);

export const discountTargetsRelations = relations(
  discountTargets,
  ({ one }) => ({
    discount: one(discounts, {
      fields: [discountTargets.discountId],
      references: [discounts.id],
    }),
    product: one(products, {
      fields: [discountTargets.productId],
      references: [products.id],
    }),
    variant: one(productVariants, {
      fields: [discountTargets.variantId],
      references: [productVariants.id],
    }),
    collection: one(collections, {
      fields: [discountTargets.collectionId],
      references: [collections.id],
    }),
  }),
);
