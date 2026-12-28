import { relations } from 'drizzle-orm/_relations';
import { integer, pgTable, uuid } from 'drizzle-orm/pg-core';
import { discountEligibilityTypeEnum } from './discount-enums.schema.js';
import { discountEligibleCustomers } from './discount-eligible-customers.schema.js';
import { discountEligibleSegments } from './discount-eligible-segments.schema.js';
import { discounts } from './discounts.schema.js';

export const discountEligibility = pgTable('discount_eligibility', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  discountId: uuid('discount_id')
    .notNull()
    .references(() => discounts.id, { onDelete: 'cascade' }),
  eligibilityType: discountEligibilityTypeEnum('eligibility_type').notNull(),
});

export const discountEligibilityRelations = relations(
  discountEligibility,
  ({ one, many }) => ({
    discount: one(discounts, {
      fields: [discountEligibility.discountId],
      references: [discounts.id],
    }),
    segments: many(discountEligibleSegments),
    customers: many(discountEligibleCustomers),
  }),
);
