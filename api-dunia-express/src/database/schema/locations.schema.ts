import { pgTable, uuid } from 'drizzle-orm/pg-core';

/** Deterministic fallback location ID used when no locations are configured yet. */
export const DEFAULT_LOCATION_ID = '00000000-0000-4000-8000-000000000001';

/** Minimal location identity table used by inventory foreign keys. */
export const locations = pgTable('locations', {
  id: uuid('id').defaultRandom().primaryKey(),
  locationName: uuid('location_name').notNull(),
});

export type Location = typeof locations.$inferSelect;
export type NewLocation = typeof locations.$inferInsert;

