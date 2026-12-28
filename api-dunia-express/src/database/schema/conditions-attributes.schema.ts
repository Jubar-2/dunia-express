import {
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { conditions } from './conditions.schema.js';
import { conditionsAttributesOperator } from './conditions-attributes-operator.schema.js';

export const conditionsAttributeDataTypeEnum = pgEnum(
  'conditions_attribute_data_type',
  ['NUM', 'FK', 'VAR'],
);

export const conditionsAttributes = pgTable(
  'conditions_attributes',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    attributeName: varchar('attribute_name', { length: 255 }).notNull(),
    label: varchar('label', { length: 100 }).notNull().unique(),
    dataType: conditionsAttributeDataTypeEnum('data_type'),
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
    operators: many(conditionsAttributesOperator),
  }),
);

export type ConditionsAttribute = typeof conditionsAttributes.$inferSelect;
export type NewConditionsAttribute = typeof conditionsAttributes.$inferInsert;

export type ConditionAttribute = ConditionsAttribute;
export type NewConditionAttribute = NewConditionsAttribute;
