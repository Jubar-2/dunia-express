import { relations } from 'drizzle-orm/_relations';
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { address } from './address.schema.js';
import { review } from './review.schema.js';

export const customer = pgTable(
  'customer',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderAddressId: integer('order_address_id').references(() => address.id, {
      onDelete: 'set null',
    }),
    fullName: varchar('full_name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    phoneNumber: varchar('phone_number', { length: 30 }).unique(),
    password: text('password').notNull(),
    avatar: text('avatar'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index('customer_order_address_id_idx').on(t.orderAddressId),
    index('customer_email_idx').on(t.email),
    index('customer_phone_number_idx').on(t.phoneNumber),
  ],
);

export const customerRelations = relations(customer, ({ one, many }) => ({
  orderAddress: one(address, {
    fields: [customer.orderAddressId],
    references: [address.id],
  }),
  reviews: many(review),
}));

export type Customer = typeof customer.$inferSelect;
export type NewCustomer = typeof customer.$inferInsert;
