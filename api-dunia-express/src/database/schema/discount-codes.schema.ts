import { relations } from 'drizzle-orm/_relations';
import {
  index,
  pgTable,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { discountRedemptions } from './discount-redemptions.schema.js';
import { discounts } from './discounts.schema.js';

export const discountCodes = pgTable(
  'discount_codes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    discountId: uuid('discount_id')
      .notNull()
      .references(() => discounts.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 100 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    unique('discount_codes_code_unique').on(t.code),
    index('discount_codes_discount_id_idx').on(t.discountId),
  ],
);

export const discountCodesRelations = relations(
  discountCodes,
  ({ one, many }) => ({
    discount: one(discounts, {
      fields: [discountCodes.discountId],
      references: [discounts.id],
    }),
    redemptions: many(discountRedemptions),
  }),
);
