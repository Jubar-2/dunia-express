import {
  index,
  integer,
  numeric,
  pgTable,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { price } from './price.schema.js';
import { unit } from './unit.schema.js';
import { subUnit } from './sub-unit.schema.js';

export const unitPrice = pgTable(
  'unit_price',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    priceId: uuid('price_id')
      .notNull()
      .unique()
      .references(() => price.id, { onDelete: 'cascade' }),
    totalAmount: numeric('total_amount', {
      precision: 12,
      scale: 4,
    }).notNull(),
    baseMeasureAmount: numeric('base_measure_amount', {
      precision: 12,
      scale: 4,
    }).notNull(),
    unitId: integer('unit_id')
      .notNull()
      .references(() => unit.id, { onDelete: 'restrict' }),
    subUnitId: integer('sub_unit_id')
      .notNull()
      .references(() => subUnit.id, { onDelete: 'restrict' }),
  },
  (t) => [
    index('unit_price_price_id_idx').on(t.priceId),
    index('unit_price_unit_id_idx').on(t.unitId),
    index('unit_price_sub_unit_id_idx').on(t.subUnitId),
  ],
);

export const unitPriceRelations = relations(unitPrice, ({ one }) => ({
  price: one(price, {
    fields: [unitPrice.priceId],
    references: [price.id],
  }),
  unit: one(unit, {
    fields: [unitPrice.unitId],
    references: [unit.id],
  }),
  subUnit: one(subUnit, {
    fields: [unitPrice.subUnitId],
    references: [subUnit.id],
  }),
}));

export type UnitPrice = typeof unitPrice.$inferSelect;
export type NewUnitPrice = typeof unitPrice.$inferInsert;
