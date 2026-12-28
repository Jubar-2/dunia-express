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
import { productVariants } from './product-variants.schema.js';
import { collectionProductSourceTypeEnum } from './collection-product-sources.schema.js';

export const collectionVariants = pgTable(
  'collection_variants',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    collectionId: uuid('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    variantId: bigint('variant_id', { mode: 'number' })
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    sourceType: collectionProductSourceTypeEnum('source_type')
      .default('CONDITION')
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    unique('collection_variants_collection_variant_unique').on(
      t.collectionId,
      t.variantId,
    ),
    index('collection_variants_collection_id_idx').on(t.collectionId),
    index('collection_variants_variant_id_idx').on(t.variantId),
  ],
);

export const collectionVariantsRelations = relations(
  collectionVariants,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionVariants.collectionId],
      references: [collections.id],
    }),
    variant: one(productVariants, {
      fields: [collectionVariants.variantId],
      references: [productVariants.id],
    }),
  }),
);

export type CollectionVariant = typeof collectionVariants.$inferSelect;
export type NewCollectionVariant = typeof collectionVariants.$inferInsert;
