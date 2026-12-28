import {
  index,
  integer,
  pgTable,
  text,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { variantAttributes } from './variant-attributes.schema.js';
import { productVariantAttributeValues } from './product-variant-attribute-values.schema.js';

export const variantAttributeValues = pgTable(
  'variant_attribute_values',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    attributeId: integer('attribute_id')
      .notNull()
      .references(() => variantAttributes.id, { onDelete: 'cascade' }),
    value: varchar('value', { length: 255 }).notNull(),
    image: text('image'),
  },
  (t) => [index('variant_attribute_values_attribute_id_idx').on(t.attributeId)],
);

export const variantAttributeValuesRelations = relations(
  variantAttributeValues,
  ({ one, many }) => ({
    attribute: one(variantAttributes, {
      fields: [variantAttributeValues.attributeId],
      references: [variantAttributes.id],
    }),
    productVariantAttributeValues: many(productVariantAttributeValues),
  }),
);

export type VariantAttributeValue = typeof variantAttributeValues.$inferSelect;
export type NewVariantAttributeValue =
  typeof variantAttributeValues.$inferInsert;
