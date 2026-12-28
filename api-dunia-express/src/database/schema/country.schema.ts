import { boolean, index, integer, pgTable, varchar } from 'drizzle-orm/pg-core';

export const country = pgTable(
  'country',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    name: varchar('name', { length: 120 }).notNull().unique(),
    iso2: varchar('iso2', { length: 2 }).notNull().unique(),
    iso3: varchar('iso3', { length: 3 }).notNull().unique(),
    phoneCode: varchar('phone_code', { length: 20 }).notNull(),
    currencyCode: varchar('currency_code', { length: 10 }).notNull(),
    currencyName: varchar('currency_name', { length: 100 }).notNull(),
    currencySymbol: varchar('currency_symbol', { length: 10 }).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    isShippingAvailable: boolean('is_shipping_available')
      .default(false)
      .notNull(),
  },
  (t) => [
    index('country_iso2_idx').on(t.iso2),
    index('country_iso3_idx').on(t.iso3),
    index('country_is_active_idx').on(t.isActive),
    index('country_is_shipping_available_idx').on(t.isShippingAvailable),
  ],
);

export type Country = typeof country.$inferSelect;
export type NewCountry = typeof country.$inferInsert;
