import { index, integer, pgTable, unique } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { conditionsAttributes } from './conditions-attributes.schema.js';
import { conditionsOperator } from './conditions-operator.schema.js';

export const conditionsAttributesOperator = pgTable(
  'conditions_attributes_operator',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    conditionsOperatorId: integer('conditions_operator_id')
      .notNull()
      .references(() => conditionsOperator.id, { onDelete: 'cascade' }),
    conditionsAttributesId: integer('conditions_attributes_id')
      .notNull()
      .references(() => conditionsAttributes.id, { onDelete: 'cascade' }),
  },
  (table) => [
    unique('conditions_attributes_operator_unique').on(
      table.conditionsOperatorId,
      table.conditionsAttributesId,
    ),
    index('conditions_attributes_operator_operator_idx').on(
      table.conditionsOperatorId,
    ),
    index('conditions_attributes_operator_attribute_idx').on(
      table.conditionsAttributesId,
    ),
  ],
);

export const conditionsAttributesOperatorRelations = relations(
  conditionsAttributesOperator,
  ({ one }) => ({
    operator: one(conditionsOperator, {
      fields: [conditionsAttributesOperator.conditionsOperatorId],
      references: [conditionsOperator.id],
    }),
    attribute: one(conditionsAttributes, {
      fields: [conditionsAttributesOperator.conditionsAttributesId],
      references: [conditionsAttributes.id],
    }),
  }),
);

export type ConditionsAttributesOperator =
  typeof conditionsAttributesOperator.$inferSelect;
export type NewConditionsAttributesOperator =
  typeof conditionsAttributesOperator.$inferInsert;
