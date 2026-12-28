import { integer, numeric, pgTable, uuid } from 'drizzle-orm/pg-core';
import {
  discountBuyRequirementEnum,
  discountRewardTypeEnum,
  discountTargetModeEnum,
} from './discount-enums.schema.js';
import { discounts } from './discounts.schema.js';

export const discountBuyXGetYRules = pgTable('discount_buy_x_get_y_rules', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  discountId: uuid('discount_id')
    .notNull()
    .references(() => discounts.id, { onDelete: 'cascade' }),
  buyRequirement: discountBuyRequirementEnum('buy_requirement').notNull(),
  buyQuantity: integer('buy_quantity'),
  buyAmount: numeric('buy_amount', { precision: 12, scale: 2 }),
  buyTargetMode: discountTargetModeEnum('buy_target_mode').notNull(),
  getQuantity: integer('get_quantity').notNull(),
  getTargetMode: discountTargetModeEnum('get_target_mode').notNull(),
  rewardType: discountRewardTypeEnum('reward_type').notNull(),
  rewardValue: numeric('reward_value', { precision: 12, scale: 2 }).notNull(),
  maxUsesPerOrder: integer('max_uses_per_order'),
});
