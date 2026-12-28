import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { collectionRules } from './collection-rules.schema.js';
import { conditionsAttributes } from './conditions-attributes.schema.js';
import { conditionsOperator } from './conditions-operator.schema.js';

export const conditions = pgTable(
  'conditions',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    ruleId: integer('rule_id')
      .notNull()
      .references(() => collectionRules.id, { onDelete: 'cascade' }),
    targetType: varchar('target_type', { length: 100 }).notNull(),
    attributeId: integer('attribute_id')
      .notNull()
      .references(() => conditionsAttributes.id, { onDelete: 'cascade' }),
    operatorId: integer('operator_id')
      .notNull()
      .references(() => conditionsOperator.id, { onDelete: 'cascade' }),
    value: text('value').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index('conditions_rule_id_idx').on(t.ruleId),
    index('conditions_attribute_id_idx').on(t.attributeId),
    index('conditions_operator_id_idx').on(t.operatorId),
  ],
);

export const conditionsRelations = relations(conditions, ({ one }) => ({
  rule: one(collectionRules, {
    fields: [conditions.ruleId],
    references: [collectionRules.id],
  }),
  attribute: one(conditionsAttributes, {
    fields: [conditions.attributeId],
    references: [conditionsAttributes.id],
  }),
  operator: one(conditionsOperator, {
    fields: [conditions.operatorId],
    references: [conditionsOperator.id],
  }),
}));

export type Condition = typeof conditions.$inferSelect;
export type NewCondition = typeof conditions.$inferInsert;
