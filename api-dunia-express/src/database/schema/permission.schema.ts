import { integer, pgTable, text } from 'drizzle-orm/pg-core';

export const permission = pgTable('permission', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  moduleName: text('module_name').notNull().unique(),
});

export type Permission = typeof permission.$inferSelect;
export type NewPermission = typeof permission.$inferInsert;
