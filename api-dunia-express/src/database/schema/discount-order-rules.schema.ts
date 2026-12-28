import { integer, numeric, pgTable, uuid } from 'drizzle-orm/pg-core';
import {
  discountRequirementTypeEnum,
  discountValueTypeEnum,
} from './discount-enums.schema.js';
import { discounts } from './discounts.schema.js';

export const discountOrderRules = pgTable('discount_order_rules', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  discountId: uuid('discount_id')
    .notNull()
    .references(() => discounts.id, { onDelete: 'cascade' }),
  valueType: discountValueTypeEnum('value_type').notNull(),
  value: numeric('value', { precision: 12, scale: 2 }).notNull(),
  requirementType: discountRequirementTypeEnum('requirement_type').notNull(),
  minimumAmount: numeric('minimum_amount', { precision: 12, scale: 2 }),
  minimumQuantity: integer('minimum_quantity'),
});
