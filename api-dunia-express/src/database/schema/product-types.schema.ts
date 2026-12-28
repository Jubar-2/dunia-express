import { integer, pgTable, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { products } from './products.schema.js';

export const productTypes = pgTable('product_types', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  title: varchar('title', { length: 255 }).notNull().unique(),
  label: varchar('label', { length: 255 }).notNull().unique(),
});

export const productTypesRelations = relations(productTypes, ({ many }) => ({
  products: many(products),
}));

export type ProductTypeRecord = typeof productTypes.$inferSelect;
export type NewProductTypeRecord = typeof productTypes.$inferInsert;
