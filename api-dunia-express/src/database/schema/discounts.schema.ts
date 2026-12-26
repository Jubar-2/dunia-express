import { relations } from 'drizzle-orm/_relations';
import {
  boolean,
  index,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import {
  discountStatusEnum,
  discountMethodEnum,
  discountTypeEnum,
} from './discount-enums.schema.js';
import { discountTargets } from './discount-targets.schema.js';
import { discountProductRules } from './discount-product-rules.schema.js';
import { discountOrderRules } from './discount-order-rules.schema.js';
import { discountBuyXGetYRules } from './discount-buy-x-get-y-rules.schema.js';
import { discountFreeShippingRules } from './discount-free-shipping-rules.schema.js';
import { discountCodes } from './discount-codes.schema.js';
import { discountEligibility } from './discount-eligibility.schema.js';
import { discountRedemptions } from './discount-redemptions.schema.js';

export const discounts = pgTable(
  'discounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    method: discountMethodEnum('method').notNull(),
    type: discountTypeEnum('type').notNull(),
    status: discountStatusEnum('status').default('ACTIVE').notNull(),
    usageLimitTotal: integer('usage_limit_total'),
    oncePerCustomer: boolean('once_per_customer').default(false).notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index('discounts_status_idx').on(t.status)],
);

export const discountsRelations = relations(discounts, ({ many }) => ({
  targets: many(discountTargets),
  productRules: many(discountProductRules),
  orderRules: many(discountOrderRules),
  buyXGetYRules: many(discountBuyXGetYRules),
  freeShippingRules: many(discountFreeShippingRules),
  codes: many(discountCodes),
  eligibility: many(discountEligibility),
  redemptions: many(discountRedemptions),
}));

export type Discount = typeof discounts.$inferSelect;
export type NewDiscount = typeof discounts.$inferInsert;
