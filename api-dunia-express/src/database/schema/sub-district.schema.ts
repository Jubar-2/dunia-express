import { relations } from 'drizzle-orm/_relations';
import { index, integer, pgTable, varchar } from 'drizzle-orm/pg-core';
import { district } from './district.schema.js';
import { ward } from './ward.schema.js';

export const subDistrict = pgTable(
  'sub_district',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    districtId: integer('district_id')
      .notNull()
      .references(() => district.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    bnName: varchar('bn_name', { length: 120 }),
  },
  (t) => [
    index('sub_district_district_id_idx').on(t.districtId),
    index('sub_district_name_idx').on(t.name),
  ],
);

export const subDistrictRelations = relations(subDistrict, ({ one, many }) => ({
  district: one(district, {
    fields: [subDistrict.districtId],
    references: [district.id],
  }),
  wards: many(ward),
}));

export type SubDistrict = typeof subDistrict.$inferSelect;
export type NewSubDistrict = typeof subDistrict.$inferInsert;
