import {
  type AnyPgColumn,
  check,
  index,
  integer,
  pgTable,
  text,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm/_relations';
import {
  setCategory,
  type SetCategory,
  type NewSetCategory,
} from './set-category.schema.js';

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: varchar('title', { length: 255 }).notNull().default(''),
    image: text('image'),
    color: text('color'),
    parentId: uuid('parent_id').references((): AnyPgColumn => categories.id, {
      onDelete: 'set null',
    }),
    layer: integer('layer').notNull().default(0),
    metaTitle: varchar('meta_title', { length: 255 }),
    metaDescription: text('meta_description'),
    metaKeywords: text('meta_keywords'),
  },
  (t) => [
    index('categories_parent_id_idx').on(t.parentId),
    index('categories_title_idx').on(t.title),
    index('categories_layer_idx').on(t.layer),
    check('categories_no_self_reference_check', sql`${t.id} <> ${t.parentId}`),
  ],
);

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: 'category_parent_children',
  }),
  children: many(categories, {
    relationName: 'category_parent_children',
  }),
  setCategories: many(setCategory),
}));

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;

export { setCategory, type SetCategory, type NewSetCategory };
