import { relations } from 'drizzle-orm/_relations';
import { index, integer, pgTable, varchar } from 'drizzle-orm/pg-core';
import { division } from './division.schema.js';
import { subDistrict } from './sub-district.schema.js';

export const district = pgTable(
  'district',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    divisionId: integer('division_id')
      .notNull()
      .references(() => division.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    bnName: varchar('bn_name', { length: 120 }),
  },
  (t) => [
    index('district_division_id_idx').on(t.divisionId),
    index('district_name_idx').on(t.name),
  ],
);

export const districtRelations = relations(district, ({ one, many }) => ({
  division: one(division, {
    fields: [district.divisionId],
    references: [division.id],
  }),
  subDistricts: many(subDistrict),
}));

export type District = typeof district.$inferSelect;
export type NewDistrict = typeof district.$inferInsert;
