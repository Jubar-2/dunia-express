import { relations } from 'drizzle-orm/_relations';
import { index, integer, pgTable, uuid } from 'drizzle-orm/pg-core';
import { discountEligibility } from './discount-eligibility.schema.js';

export const discountEligibleSegments = pgTable(
  'discount_eligible_segments',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    eligibilityId: integer('eligibility_id')
      .notNull()
      .references(() => discountEligibility.id, { onDelete: 'cascade' }),
    segmentId: uuid('segment_id').notNull(),
  },
  (t) => [index('discount_eligible_segments_segment_id_idx').on(t.segmentId)],
);

export const discountEligibleSegmentsRelations = relations(
  discountEligibleSegments,
  ({ one }) => ({
    eligibility: one(discountEligibility, {
      fields: [discountEligibleSegments.eligibilityId],
      references: [discountEligibility.id],
    }),
  }),
);
