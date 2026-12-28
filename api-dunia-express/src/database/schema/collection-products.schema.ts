import {
  bigint,
  index,
  integer,
  pgTable,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { collections } from './collections.schema.js';
import { products } from './products.schema.js';
import { collectionProductSources } from './collection-product-sources.schema.js';

export const collectionProducts = pgTable(
  'collection_products',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    collectionId: uuid('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    productId: bigint('product_id', { mode: 'number' })
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    unique('collection_products_collection_product_unique').on(
      t.collectionId,
      t.productId,
    ),
    index('collection_products_collection_id_idx').on(t.collectionId),
    index('collection_products_product_id_idx').on(t.productId),
  ],
);

export const collectionProductsRelations = relations(
  collectionProducts,
  ({ one, many }) => ({
    collection: one(collections, {
      fields: [collectionProducts.collectionId],
      references: [collections.id],
    }),
    product: one(products, {
      fields: [collectionProducts.productId],
      references: [products.id],
    }),
    sources: many(collectionProductSources),
  }),
);

export type CollectionProduct = typeof collectionProducts.$inferSelect;
export type NewCollectionProduct = typeof collectionProducts.$inferInsert;
