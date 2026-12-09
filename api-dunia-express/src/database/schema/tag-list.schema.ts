import { pgTable, uuid, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { tag } from './tag.schema.js';

export const tagList = pgTable('tag_list', {
  id: uuid('id').defaultRandom().primaryKey(),
  value: varchar('value', { length: 255 }).notNull().unique(),
});

export const tagListRelations = relations(tagList, ({ many }) => ({
  tags: many(tag),
}));

export type TagList = typeof tagList.$inferSelect;
export type NewTagList = typeof tagList.$inferInsert;
