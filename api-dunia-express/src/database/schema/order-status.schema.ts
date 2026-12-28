import { relations } from 'drizzle-orm/_relations';
import { integer, pgTable, varchar } from 'drizzle-orm/pg-core';
import { orderTrack } from './order-track.schema.js';

export const orderStatus = pgTable('order_status', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  statusName: varchar('status_name', { length: 100 }).notNull().unique(),
  label: varchar('label', { length: 100 }).notNull().unique(),
});

export const orderStatusRelations = relations(orderStatus, ({ many }) => ({
  orderTracks: many(orderTrack),
}));

export type OrderStatus = typeof orderStatus.$inferSelect;
export type NewOrderStatus = typeof orderStatus.$inferInsert;
