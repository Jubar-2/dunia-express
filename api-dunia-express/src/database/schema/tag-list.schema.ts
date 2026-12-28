import { integer, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { tag } from './tag.schema.js';

export const tagList = pgTable('tag_list', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  value: varchar('value', { length: 255 }).notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const tagListRelations = relations(tagList, ({ many }) => ({
  tags: many(tag),
}));

export type TagList = typeof tagList.$inferSelect;
export type NewTagList = typeof tagList.$inferInsert;
