import { relations } from 'drizzle-orm/_relations';
import { index, integer, pgTable, uuid } from 'drizzle-orm/pg-core';
import { discountEligibility } from './discount-eligibility.schema.js';

export const discountEligibleCustomers = pgTable(
  'discount_eligible_customers',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    eligibilityId: integer('eligibility_id')
      .notNull()
      .references(() => discountEligibility.id, { onDelete: 'cascade' }),
    customerId: uuid('customer_id').notNull(),
  },
  (t) => [
    index('discount_eligible_customers_customer_id_idx').on(t.customerId),
  ],
);

export const discountEligibleCustomersRelations = relations(
  discountEligibleCustomers,
  ({ one }) => ({
    eligibility: one(discountEligibility, {
      fields: [discountEligibleCustomers.eligibilityId],
      references: [discountEligibility.id],
    }),
  }),
);
