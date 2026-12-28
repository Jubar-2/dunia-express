import { relations } from 'drizzle-orm/_relations';
import { index, integer, pgTable, varchar } from 'drizzle-orm/pg-core';
import { subDistrict } from './sub-district.schema.js';

export const ward = pgTable(
  'ward',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    subDistrictId: integer('sub_district_id')
      .notNull()
      .references(() => subDistrict.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    bnName: varchar('bn_name', { length: 120 }),
  },
  (t) => [
    index('ward_sub_district_id_idx').on(t.subDistrictId),
    index('ward_name_idx').on(t.name),
  ],
);

export const wardRelations = relations(ward, ({ one }) => ({
  subDistrict: one(subDistrict, {
    fields: [ward.subDistrictId],
    references: [subDistrict.id],
  }),
}));

export type Ward = typeof ward.$inferSelect;
export type NewWard = typeof ward.$inferInsert;
