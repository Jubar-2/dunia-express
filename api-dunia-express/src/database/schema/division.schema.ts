import { relations } from 'drizzle-orm/_relations';
import { index, integer, pgTable, varchar } from 'drizzle-orm/pg-core';
import { country } from './country.schema.js';
import { district } from './district.schema.js';

export const division = pgTable(
  'division',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    countryId: integer('country_id')
      .notNull()
      .references(() => country.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    bnName: varchar('bn_name', { length: 120 }),
  },
  (t) => [
    index('division_country_id_idx').on(t.countryId),
    index('division_name_idx').on(t.name),
  ],
);

export const divisionRelations = relations(division, ({ one, many }) => ({
  country: one(country, {
    fields: [division.countryId],
    references: [country.id],
  }),
  districts: many(district),
}));

export type Division = typeof division.$inferSelect;
export type NewDivision = typeof division.$inferInsert;
