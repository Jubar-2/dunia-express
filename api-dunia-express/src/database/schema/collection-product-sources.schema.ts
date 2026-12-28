import { relations } from 'drizzle-orm/_relations';
import { index, integer, pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { collectionProducts } from './collection-products.schema.js';

export const collectionProductSourceTypeEnum = pgEnum(
  'collection_product_source_type',
  ['MANUAL', 'CONDITION','COLLECTION'],
);

export const collectionProductSources = pgTable(
  'collection_product_sources',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    collectionProductId: integer('collection_product_id')
      .notNull()
      .references(() => collectionProducts.id, { onDelete: 'cascade' }),
    sourceType: collectionProductSourceTypeEnum('source_type').notNull(),
  },
  (t) => [
    index('collection_product_sources_collection_product_id_idx').on(
      t.collectionProductId,
    ),
  ],
);

export const collectionProductSourcesRelations = relations(
  collectionProductSources,
  ({ one }) => ({
    collectionProduct: one(collectionProducts, {
      fields: [collectionProductSources.collectionProductId],
      references: [collectionProducts.id],
    }),
  }),
);

export type CollectionProductSource =
  typeof collectionProductSources.$inferSelect;
export type NewCollectionProductSource =
  typeof collectionProductSources.$inferInsert;
export type CollectionProductSourceType =
  (typeof collectionProductSourceTypeEnum.enumValues)[number];
