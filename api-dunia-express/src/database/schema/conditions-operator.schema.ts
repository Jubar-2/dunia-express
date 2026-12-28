import {
  index,
  integer,
  pgTable,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { conditions } from './conditions.schema.js';
import { conditionsAttributesOperator } from './conditions-attributes-operator.schema.js';

export const conditionsOperator = pgTable(
  'conditions_operator',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    operator: varchar('operator', { length: 100 }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    value: varchar('value', { length: 100 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index('conditions_operator_operator_idx').on(t.operator)],
);

export const conditionsOperatorRelations = relations(
  conditionsOperator,
  ({ many }) => ({
    conditions: many(conditions),
    attributes: many(conditionsAttributesOperator),
  }),
);

export type ConditionsOperator = typeof conditionsOperator.$inferSelect;
export type NewConditionsOperator = typeof conditionsOperator.$inferInsert;

export type ConditionsOperators = ConditionsOperator;
export type ConditionOperator = ConditionsOperator;
export type NewConditionOperator = NewConditionsOperator;
