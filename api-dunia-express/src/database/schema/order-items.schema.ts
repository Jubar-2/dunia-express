import { relations } from 'drizzle-orm/_relations';
import {
  bigint,
  index,
  integer,
  numeric,
  pgTable,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { orders } from './orders.schema.js';
import { products } from './products.schema.js';
import { productVariants } from './product-variants.schema.js';

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: bigint('product_id', { mode: 'number' }).references(() => products.id, {
      onDelete: 'set null',
    }),
    variantId: bigint('variant_id', { mode: 'number' }).references(() => productVariants.id, {
      onDelete: 'set null',
    }),
    productTitle: varchar('product_title', { length: 255 }).notNull(),
    variantTitle: varchar('variant_title', { length: 255 }),
    sku: varchar('sku', { length: 100 }),
    unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
    quantity: integer('quantity').notNull(),
    discountAmount: numeric('discount_amount', { precision: 12, scale: 2 })
      .default('0')
      .notNull(),
    taxAmount: numeric('tax_amount', { precision: 12, scale: 2 })
      .default('0')
      .notNull(),
    totalPrice: numeric('total_price', { precision: 12, scale: 2 }).notNull(),
  },
  (t) => [
    index('order_items_order_id_idx').on(t.orderId),
    index('order_items_product_id_idx').on(t.productId),
    index('order_items_variant_id_idx').on(t.variantId),
    index('order_items_sku_idx').on(t.sku),
  ],
);

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  variant: one(productVariants, {
    fields: [orderItems.variantId],
    references: [productVariants.id],
  }),
}));

export type OrderItem = typeof orderItems.$inferSelect;
export type NewOrderItem = typeof orderItems.$inferInsert;
