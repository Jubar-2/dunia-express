import {
  index,
  integer,
  pgTable,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { unit } from './unit.schema.js';

export const subUnit = pgTable(
  'sub_unit',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    unitId: integer('unit_id')
      .notNull()
      .references(() => unit.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 50 }).notNull(),
  },
  (t) => [
    unique('sub_unit_unit_id_name_unique').on(t.unitId, t.name),
    index('sub_unit_unit_id_idx').on(t.unitId),
  ],
);

export const subUnitRelations = relations(subUnit, ({ one }) => ({
  unit: one(unit, {
    fields: [subUnit.unitId],
    references: [unit.id],
  }),
}));

export type SubUnit = typeof subUnit.$inferSelect;
export type NewSubUnit = typeof subUnit.$inferInsert;
