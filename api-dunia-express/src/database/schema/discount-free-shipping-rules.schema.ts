import { numeric, pgTable, uuid } from 'drizzle-orm/pg-core';
import { discounts } from './discounts.schema.js';

export const discountFreeShippingRules = pgTable(
  'discount_free_shipping_rules',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    discountId: uuid('discount_id')
      .notNull()
      .references(() => discounts.id, { onDelete: 'cascade' }),
    maximumShippingAmount: numeric('maximum_shipping_amount', {
      precision: 12,
      scale: 2,
    }),
  },
);
