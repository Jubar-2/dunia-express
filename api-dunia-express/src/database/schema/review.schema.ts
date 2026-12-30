import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm/_relations';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { products } from './products.schema.js';
import { customer } from './customer.schema.js';

export const review = pgTable(
  'review',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    productId: bigint('product_id', { mode: 'number' })
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customer.id, { onDelete: 'cascade' }),
    rating: smallint('rating').notNull(),
    title: varchar('title', { length: 150 }),
    comment: text('comment'),
    isVerifiedPurchase: boolean('is_verified_purchase').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index('review_product_id_idx').on(t.productId),
    index('review_customer_id_idx').on(t.customerId),
    index('review_rating_idx').on(t.rating),
    check('review_rating_range_check', sql`${t.rating} >= 1 AND ${t.rating} <= 5`),
  ],
);

export const reviewRelations = relations(review, ({ one }) => ({
  product: one(products, {
    fields: [review.productId],
    references: [products.id],
  }),
  customer: one(customer, {
    fields: [review.customerId],
    references: [customer.id],
  }),
}));

export type Review = typeof review.$inferSelect;
export type NewReview = typeof review.$inferInsert;
