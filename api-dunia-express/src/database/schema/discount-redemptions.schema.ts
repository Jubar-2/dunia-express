import { relations } from 'drizzle-orm/_relations';
import { index, numeric, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { discountCodes } from './discount-codes.schema.js';
import { discountRedemptionStatusEnum } from './discount-enums.schema.js';
import { discounts } from './discounts.schema.js';

export const discountRedemptions = pgTable(
  'discount_redemptions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    discountId: uuid('discount_id')
      .notNull()
      .references(() => discounts.id, { onDelete: 'cascade' }),
    discountCodeId: uuid('discount_code_id').references(
      () => discountCodes.id,
      { onDelete: 'set null' },
    ),
    orderId: uuid('order_id').notNull(),
    customerId: uuid('customer_id'),
    discountAmount: numeric('discount_amount', {
      precision: 12,
      scale: 2,
    }).notNull(),
    status: discountRedemptionStatusEnum('status').default('APPLIED').notNull(),
    redeemedAt: timestamp('redeemed_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index('discount_redemptions_discount_id_idx').on(t.discountId),
    index('discount_redemptions_order_id_idx').on(t.orderId),
    index('discount_redemptions_customer_id_idx').on(t.customerId),
  ],
);

export const discountRedemptionsRelations = relations(
  discountRedemptions,
  ({ one }) => ({
    discount: one(discounts, {
      fields: [discountRedemptions.discountId],
      references: [discounts.id],
    }),
    code: one(discountCodes, {
      fields: [discountRedemptions.discountCodeId],
      references: [discountCodes.id],
    }),
  }),
);
