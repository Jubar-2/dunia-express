import { index, integer, pgTable, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { variantAttributeValues } from './variant-attribute-values.schema.js';

export const variantAttributes = pgTable(
  'variant_attributes',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    name: varchar('name', { length: 255 }).notNull(),
  },
  (t) => [index('variant_attributes_name_idx').on(t.name)],
);

export const variantAttributesRelations = relations(
  variantAttributes,
  ({ many }) => ({
    values: many(variantAttributeValues),
  }),
);

export type VariantAttribute = typeof variantAttributes.$inferSelect;
export type NewVariantAttribute = typeof variantAttributes.$inferInsert;
