import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { conditions } from './conditions.schema.js';

export const conditionsAttributes = pgTable(
  'conditions_attributes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    attributeName: varchar('attribute_name', { length: 255 }).notNull(),
    label: varchar('label', { length: 100 }).notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index('conditions_attributes_name_idx').on(t.attributeName),
    index('conditions_attributes_label_idx').on(t.label),
  ],
);

export const conditionsAttributesRelations = relations(
  conditionsAttributes,
  ({ many }) => ({
    conditions: many(conditions),
  }),
);

export type ConditionsAttribute = typeof conditionsAttributes.$inferSelect;
export type NewConditionsAttribute = typeof conditionsAttributes.$inferInsert;

export type ConditionAttribute = ConditionsAttribute;
export type NewConditionAttribute = NewConditionsAttribute;
