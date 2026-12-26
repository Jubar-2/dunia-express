import { relations } from 'drizzle-orm/_relations';
import { index, numeric, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { orderItems } from './order-items.schema.js';

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    customerId: uuid('customer_id'),
    totalPrice: numeric('total_price', { precision: 12, scale: 2 })
      .default('0')
      .notNull(),
    discountAmount: numeric('discount_amount', { precision: 12, scale: 2 })
      .default('0')
      .notNull(),
    taxAmount: numeric('tax_amount', { precision: 12, scale: 2 })
      .default('0')
      .notNull(),
    invoiceId: uuid('invoice_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index('orders_customer_id_idx').on(t.customerId),
    index('orders_invoice_id_idx').on(t.invoiceId),
    index('orders_created_at_idx').on(t.createdAt),
  ],
);

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
