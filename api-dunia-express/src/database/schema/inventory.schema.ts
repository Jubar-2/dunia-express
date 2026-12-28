import { relations } from 'drizzle-orm/_relations';
import {
  bigint,
  integer,
  pgTable,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { productVariants } from './product-variants.schema.js';
import { locations } from './locations.schema.js';

export const inventory = pgTable(
  'inventory',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    variantId: bigint('variant_id', { mode: 'number' })
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    locationId: uuid('location_id')
      .notNull()
      .references(() => locations.id, { onDelete: 'cascade' }),
    unavailable: integer('unavailable').default(0).notNull(),
    committed: integer('committed').default(0).notNull(),
    available: integer('available').default(0).notNull(),
    onHand: integer('on_hand').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [unique('inventory_variant_location_unique').on(table.variantId, table.locationId)],
);

export const inventoryRelations = relations(inventory, ({ one }) => ({
  variant: one(productVariants, {
    fields: [inventory.variantId],
    references: [productVariants.id],
  }),
  location: one(locations, {
    fields: [inventory.locationId],
    references: [locations.id],
  }),
}));

export type Inventory = typeof inventory.$inferSelect;
export type NewInventory = typeof inventory.$inferInsert;
