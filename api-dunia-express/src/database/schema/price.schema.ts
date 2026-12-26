import { numeric, pgEnum, pgTable, uuid } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { unitPrice } from './unit-price.schema.js';

export const priceTypeEnum = pgEnum('price_type', ['PRODUCT', 'VARIANT']);

export const price = pgTable('price', {
  id: uuid('id').defaultRandom().primaryKey(),
  regularPrice: numeric('regular_price', {
    precision: 12,
    scale: 2,
  }).notNull(),
  compareAtPrice: numeric('compare_at_price', {
    precision: 12,
    scale: 2,
  }),
  type: priceTypeEnum('type').default('PRODUCT').notNull(),
});

export const priceRelations = relations(price, ({ one }) => ({
  unitPrice: one(unitPrice, {
    fields: [price.id],
    references: [unitPrice.priceId],
  }),
}));

export type Price = typeof price.$inferSelect;
export type NewPrice = typeof price.$inferInsert;
export type PriceType = (typeof priceTypeEnum.enumValues)[number];
