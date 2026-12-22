import { pgEnum } from 'drizzle-orm/pg-core';

export const discountMethodEnum = pgEnum('discount_method', [
  'PRODUCT',
  'ORDER',
  'BUY_X_GET_Y',
  'FREE_SHIPPING',
]);
export const discountTypeEnum = pgEnum('discount_type', ['CODE', 'AUTOMATIC']);
export const discountStatusEnum = pgEnum('discount_status', [
  'ACTIVE',
  'SCHEDULED',
  'EXPIRED',
  'DISABLED',
]);
export const discountTargetGroupEnum = pgEnum('discount_target_group', [
  'PRODUCT',
  'VARIANT',
  'COLLECTION',
]);
export const discountValueTypeEnum = pgEnum('discount_value_type', [
  'PERCENTAGE',
  'AMOUNT_OFF',
]);
export const discountTargetModeEnum = pgEnum('discount_target_mode', [
  'ALL_PRODUCTS',
  'SPECIFIC_TARGETS',
]);
export const discountRequirementTypeEnum = pgEnum('discount_requirement_type', [
  'MINIMUM_AMOUNT',
  'MINIMUM_QUANTITY',
]);
export const discountBuyRequirementEnum = pgEnum('discount_buy_requirement', [
  'QUANTITY',
  'AMOUNT',
]);
export const discountRewardTypeEnum = pgEnum('discount_reward_type', [
  'PERCENTAGE',
  'AMOUNT_OFF',
  'FREE',
]);
export const discountEligibilityTypeEnum = pgEnum('discount_eligibility_type', [
  'EVERYONE',
  'CUSTOMERS',
  'SEGMENTS',
]);
export const discountRedemptionStatusEnum = pgEnum(
  'discount_redemption_status',
  ['APPLIED', 'REDEEMED', 'CANCELLED'],
);
