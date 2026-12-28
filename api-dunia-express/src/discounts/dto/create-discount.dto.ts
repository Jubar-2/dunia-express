import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  discountBuyRequirementEnum,
  discountEligibilityTypeEnum,
  discountMethodEnum,
  discountRequirementTypeEnum,
  discountRewardTypeEnum,
  discountStatusEnum,
  discountTargetGroupEnum,
  discountTargetModeEnum,
  discountTypeEnum,
  discountValueTypeEnum,
} from '../../database/schema/discount-enums.schema.js';

export type DiscountMethod = (typeof discountMethodEnum.enumValues)[number];
export type DiscountType = (typeof discountTypeEnum.enumValues)[number];
export type DiscountStatus = (typeof discountStatusEnum.enumValues)[number];
export type DiscountTargetGroup =
  (typeof discountTargetGroupEnum.enumValues)[number];
export type DiscountValueType =
  (typeof discountValueTypeEnum.enumValues)[number];
export type DiscountTargetMode =
  (typeof discountTargetModeEnum.enumValues)[number];
export type DiscountRequirementType =
  (typeof discountRequirementTypeEnum.enumValues)[number];
export type DiscountBuyRequirement =
  (typeof discountBuyRequirementEnum.enumValues)[number];
export type DiscountRewardType =
  (typeof discountRewardTypeEnum.enumValues)[number];
export type DiscountEligibilityType =
  (typeof discountEligibilityTypeEnum.enumValues)[number];

export class DiscountTargetDto {
  @ApiProperty({ enum: discountTargetGroupEnum.enumValues })
  @IsEnum(discountTargetGroupEnum.enumValues)
  targetGroup: DiscountTargetGroup;

  @ApiPropertyOptional({ type: Number, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId?: number | null;

  @ApiPropertyOptional({ type: Number, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  variantId?: number | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('all')
  collectionId?: string | null;
}

export class DiscountProductRuleDto {
  @ApiProperty({ enum: discountValueTypeEnum.enumValues })
  @IsEnum(discountValueTypeEnum.enumValues)
  valueType: DiscountValueType;

  @ApiProperty({ example: 15 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  value: number;

  @ApiProperty({ enum: discountTargetModeEnum.enumValues })
  @IsEnum(discountTargetModeEnum.enumValues)
  targetMode: DiscountTargetMode;
}

export class DiscountOrderRuleDto {
  @ApiProperty({ enum: discountValueTypeEnum.enumValues })
  @IsEnum(discountValueTypeEnum.enumValues)
  valueType: DiscountValueType;

  @ApiProperty({ example: 20 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  value: number;

  @ApiProperty({ enum: discountRequirementTypeEnum.enumValues })
  @IsEnum(discountRequirementTypeEnum.enumValues)
  requirementType: DiscountRequirementType;

  @ApiPropertyOptional({ example: 1000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minimumAmount?: number | null;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  minimumQuantity?: number | null;
}

export class DiscountBuyXGetYRuleDto {
  @ApiProperty({ enum: discountBuyRequirementEnum.enumValues })
  @IsEnum(discountBuyRequirementEnum.enumValues)
  buyRequirement: DiscountBuyRequirement;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  buyQuantity?: number | null;

  @ApiPropertyOptional({ example: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  buyAmount?: number | null;

  @ApiProperty({ enum: discountTargetModeEnum.enumValues })
  @IsEnum(discountTargetModeEnum.enumValues)
  buyTargetMode: DiscountTargetMode;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  getQuantity: number;

  @ApiProperty({ enum: discountTargetModeEnum.enumValues })
  @IsEnum(discountTargetModeEnum.enumValues)
  getTargetMode: DiscountTargetMode;

  @ApiProperty({ enum: discountRewardTypeEnum.enumValues })
  @IsEnum(discountRewardTypeEnum.enumValues)
  rewardType: DiscountRewardType;

  @ApiProperty({ example: 100 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  rewardValue: number;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxUsesPerOrder?: number | null;
}

export class DiscountFreeShippingRuleDto {
  @ApiPropertyOptional({ example: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maximumShippingAmount?: number | null;
}

export class DiscountEligibilityDto {
  @ApiProperty({ enum: discountEligibilityTypeEnum.enumValues })
  @IsEnum(discountEligibilityTypeEnum.enumValues)
  eligibilityType: DiscountEligibilityType;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  customerIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  segmentIds?: string[];
}

export class CreateDiscountDto {
  @ApiProperty({ example: 'Summer Sale 20%' })
  @IsString()
  @IsNotEmpty({ message: 'Discount title is required' })
  @MaxLength(255)
  title: string;

  @ApiProperty({ enum: discountMethodEnum.enumValues })
  @IsEnum(discountMethodEnum.enumValues)
  method: DiscountMethod;

  @ApiProperty({ enum: discountTypeEnum.enumValues })
  @IsEnum(discountTypeEnum.enumValues)
  type: DiscountType;

  @ApiPropertyOptional({
    enum: discountStatusEnum.enumValues,
    default: 'ACTIVE',
  })
  @IsOptional()
  @IsEnum(discountStatusEnum.enumValues)
  status?: DiscountStatus;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  usageLimitTotal?: number | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  oncePerCustomer?: boolean;

  @ApiPropertyOptional({ example: '2026-12-23T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  startsAt?: string | null;

  @ApiPropertyOptional({ example: '2027-01-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  endsAt?: string | null;

  @ApiPropertyOptional({
    type: [String],
    example: ['SUMMER20'],
    description: 'Discount codes (required when type is CODE)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  codes?: string[];

  @ApiPropertyOptional({ type: [DiscountTargetDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DiscountTargetDto)
  targets?: DiscountTargetDto[];

  @ApiPropertyOptional({ type: DiscountProductRuleDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => DiscountProductRuleDto)
  productRule?: DiscountProductRuleDto | null;

  @ApiPropertyOptional({ type: DiscountOrderRuleDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => DiscountOrderRuleDto)
  orderRule?: DiscountOrderRuleDto | null;

  @ApiPropertyOptional({ type: DiscountBuyXGetYRuleDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => DiscountBuyXGetYRuleDto)
  buyXGetYRule?: DiscountBuyXGetYRuleDto | null;

  @ApiPropertyOptional({ type: DiscountFreeShippingRuleDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => DiscountFreeShippingRuleDto)
  freeShippingRule?: DiscountFreeShippingRuleDto | null;

  @ApiPropertyOptional({ type: DiscountEligibilityDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => DiscountEligibilityDto)
  eligibility?: DiscountEligibilityDto | null;
}

export class QueryDiscountDto {
  @ApiPropertyOptional({ example: 'summer' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: discountStatusEnum.enumValues })
  @IsOptional()
  @IsEnum(discountStatusEnum.enumValues)
  status?: DiscountStatus;

  @ApiPropertyOptional({ enum: discountTypeEnum.enumValues })
  @IsOptional()
  @IsEnum(discountTypeEnum.enumValues)
  type?: DiscountType;

  @ApiPropertyOptional({ enum: discountMethodEnum.enumValues })
  @IsOptional()
  @IsEnum(discountMethodEnum.enumValues)
  method?: DiscountMethod;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    enum: ['createdAt', 'updatedAt', 'title', 'status', 'startsAt', 'endsAt'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsEnum([
    'createdAt',
    'updatedAt',
    'title',
    'status',
    'startsAt',
    'endsAt',
  ] as const)
  sortBy?:
    | 'createdAt'
    | 'updatedAt'
    | 'title'
    | 'status'
    | 'startsAt'
    | 'endsAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsEnum(['asc', 'desc'] as const)
  sortOrder?: 'asc' | 'desc';
}
