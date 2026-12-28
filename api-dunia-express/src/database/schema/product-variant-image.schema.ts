import {
  bigint,
  integer,
  pgTable,
  text,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { productVariants } from './product-variants.schema.js';

export const productVariantImage = pgTable('product_variant_image', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  variantId: bigint('variant_id', { mode: 'number' })
    .notNull()
    .unique()
    .references(() => productVariants.id, { onDelete: 'cascade' }),
  image: text('image').notNull(),
  altText: varchar('alt_text', { length: 255 }),
});

export const productVariantImageRelations = relations(
  productVariantImage,
  ({ one }) => ({
    variant: one(productVariants, {
      fields: [productVariantImage.variantId],
      references: [productVariants.id],
    }),
  }),
);

export type ProductVariantImage = typeof productVariantImage.$inferSelect;
export type NewProductVariantImage = typeof productVariantImage.$inferInsert;
