import { index, pgTable, unique, uuid } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { products } from './products.schema.js';
import { tagList } from './tag-list.schema.js';

export const tag = pgTable(
  'tag',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    tagListId: uuid('tag_list_id')
      .references(() => tagList.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (t) => [
    unique('tag_product_id_tag_list_id_unique').on(t.productId, t.tagListId),
    index('tag_product_id_idx').on(t.productId),
    index('tag_tag_list_id_idx').on(t.tagListId),
  ],
);

export const tagRelations = relations(tag, ({ one }) => ({
  product: one(products, {
    fields: [tag.productId],
    references: [products.id],
  }),
  tagList: one(tagList, {
    fields: [tag.tagListId],
    references: [tagList.id],
  }),
}));

export type Tag = typeof tag.$inferSelect;
export type NewTag = typeof tag.$inferInsert;
