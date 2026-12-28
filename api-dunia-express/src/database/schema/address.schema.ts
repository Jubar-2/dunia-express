import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
} from 'drizzle-orm/pg-core';

export const addressTypeEnum = pgEnum('address_type', ['HOME', 'OFFICE']);

export const address = pgTable(
  'address',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    countryId: integer('country_id'),
    divisionId: integer('division_id'),
    districtId: integer('district_id'),
    subDistrictId: integer('sub_district_id'),
    wardId: integer('ward_id'),
    address: text('address').notNull(),
    addressType: addressTypeEnum('address_type').notNull(),
  },
  (t) => [
    index('address_country_id_idx').on(t.countryId),
    index('address_division_id_idx').on(t.divisionId),
    index('address_district_id_idx').on(t.districtId),
    index('address_sub_district_id_idx').on(t.subDistrictId),
    index('address_ward_id_idx').on(t.wardId),
    index('address_type_idx').on(t.addressType),
  ],
);

export type Address = typeof address.$inferSelect;
export type NewAddress = typeof address.$inferInsert;
export type AddressType = (typeof addressTypeEnum.enumValues)[number];
