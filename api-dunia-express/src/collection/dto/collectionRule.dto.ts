import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CollectionTargetType, ConditionDto } from './condition.dto.js';

export enum CollectionActionType {
  INCLUDE = 'INCLUDE',
  EXCLUDE = 'EXCLUDE',
}

export enum CollectionMatchType {
  ANY = 'ANY',
  ALL = 'ALL',
}

export class CreateCollectionRuleDto {
  @ApiProperty({
    enum: CollectionTargetType,
    enumName: 'CollectionTargetType',
    description: 'Target entity to evaluate (PRODUCT, VARIANT, COLLECTION)',
    example: CollectionTargetType.PRODUCT,
  })
  @IsEnum(CollectionTargetType)
  targetType: CollectionTargetType;

  @ApiProperty({
    enum: CollectionActionType,
    enumName: 'CollectionActionType',
    description: 'Whether matching products are included or excluded',
    example: CollectionActionType.INCLUDE,
  })
  @IsEnum(CollectionActionType)
  actionType: CollectionActionType;

  @ApiProperty({
    enum: CollectionMatchType,
    enumName: 'CollectionMatchType',
    description: 'Match logic across conditions: ALL (AND) vs ANY (OR)',
    example: CollectionMatchType.ALL,
  })
  @IsEnum(CollectionMatchType)
  matchType: CollectionMatchType;

  @ApiPropertyOptional({
    description:
      'Priority order for evaluating rules (lower numbers have higher priority)',
    example: 0,
    default: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number;

  @ApiPropertyOptional({
    type: () => [ConditionDto],
    description: 'Conditions evaluated by this rule',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConditionDto)
  conditions?: ConditionDto[];
}

export class PreviewCollectionRuleDto {
  @ApiProperty({
    enum: CollectionTargetType,
    enumName: 'CollectionTargetType',
    description: 'Target entity to evaluate (PRODUCT, VARIANT, COLLECTION)',
    example: CollectionTargetType.PRODUCT,
  })
  @IsEnum(CollectionTargetType)
  targetType: CollectionTargetType;

  @ApiProperty({
    enum: CollectionActionType,
    enumName: 'CollectionActionType',
    description: 'Whether matching products are included or excluded',
    example: CollectionActionType.INCLUDE,
  })
  @IsEnum(CollectionActionType)
  actionType: CollectionActionType;

  @ApiProperty({
    enum: CollectionMatchType,
    enumName: 'CollectionMatchType',
    description: 'Match logic across conditions: ALL (AND) vs ANY (OR)',
    example: CollectionMatchType.ALL,
  })
  @IsEnum(CollectionMatchType)
  matchType: CollectionMatchType;

  @ApiProperty({
    description:
      'Priority order for evaluating rules (lower numbers have higher priority)',
    example: 1,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  priority: number;

  @ApiPropertyOptional({
    type: () => [ConditionDto],
    description: 'Conditions evaluated by this rule',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConditionDto)
  conditions?: ConditionDto[];
}
