import { integer, pgTable, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { subUnit } from './sub-unit.schema.js';

export const unit = pgTable('unit', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  name: varchar('name', { length: 50 }).notNull().unique(),
});

export const unitRelations = relations(unit, ({ many }) => ({
  subUnits: many(subUnit),
}));

export type Unit = typeof unit.$inferSelect;
export type NewUnit = typeof unit.$inferInsert;
