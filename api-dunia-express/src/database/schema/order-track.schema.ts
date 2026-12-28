import { relations } from 'drizzle-orm/_relations';
import { index, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { orders } from './orders.schema.js';
import { orderStatus } from './order-status.schema.js';

export const orderTrack = pgTable(
  'order_track',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    statusId: integer('status_id')
      .notNull()
      .references(() => orderStatus.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index('order_track_order_id_idx').on(t.orderId),
    index('order_track_status_id_idx').on(t.statusId),
    index('order_track_created_at_idx').on(t.createdAt),
  ],
);

export const orderTrackRelations = relations(orderTrack, ({ one }) => ({
  order: one(orders, {
    fields: [orderTrack.orderId],
    references: [orders.id],
  }),
  status: one(orderStatus, {
    fields: [orderTrack.statusId],
    references: [orderStatus.id],
  }),
}));

export type OrderTrack = typeof orderTrack.$inferSelect;
export type NewOrderTrack = typeof orderTrack.$inferInsert;
