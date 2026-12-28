import { integer, numeric, pgTable, uuid } from 'drizzle-orm/pg-core';
import {
  discountTargetModeEnum,
  discountValueTypeEnum,
} from './discount-enums.schema.js';
import { discounts } from './discounts.schema.js';

export const discountProductRules = pgTable('discount_product_rules', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  discountId: uuid('discount_id')
    .notNull()
    .references(() => discounts.id, { onDelete: 'cascade' }),
  valueType: discountValueTypeEnum('value_type').notNull(),
  value: numeric('value', { precision: 12, scale: 2 }).notNull(),
  targetMode: discountTargetModeEnum('target_mode').notNull(),
});
