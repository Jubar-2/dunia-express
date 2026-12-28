import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  collectionStatusEnum,
  type CollectionStatus,
} from '../../database/schema/collections.schema.js';
import { CreateCollectionRuleDto } from './collectionRule.dto.js';

export class UpdateCollectionDto {
  @ApiPropertyOptional({
    type: [Number],
    description: 'Replace manually included product IDs for the collection',
  })
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  productIds?: number[];

  @ApiPropertyOptional({
    type: [Number],
    description: 'Replace manually included variant IDs for the collection',
  })
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  variantIds?: number[];

  @ApiPropertyOptional({
    type: [String],
    description: 'Existing collections to include as sources',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  collectionIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    description: 'Existing collections to exclude from automatic membership',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  excludedCollectionIds?: string[];

  @ApiPropertyOptional({
    example: 'Summer Electronics 2026',
    description: 'Updated collection title',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({
    example: 'Updated collection description',
    description: 'Updated collection description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/images/new-banner.png',
    description: 'Updated banner or thumbnail URL',
  })
  @IsOptional()
  @IsString()
  thumbnail?: string;

  @ApiPropertyOptional({
    enum: collectionStatusEnum.enumValues,
    example: 'ACTIVE',
    description: 'Updated collection status (ACTIVE, DRAFT, or ARCHIVED)',
  })
  @IsOptional()
  @IsEnum(collectionStatusEnum.enumValues, {
    message: 'status must be ACTIVE, DRAFT, or ARCHIVED',
  })
  status?: CollectionStatus;

  @ApiPropertyOptional({
    example: 'Summer Electronics | Dunia Express',
    description: 'Updated SEO meta title',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  metaTitle?: string;

  @ApiPropertyOptional({
    example: 'Shop curated summer electronics.',
    description: 'Updated SEO meta description',
  })
  @IsOptional()
  @IsString()
  metaDescription?: string;

  @ApiPropertyOptional({
    example: 'electronics, summer, deals',
    description: 'Updated SEO meta keywords',
  })
  @IsOptional()
  @IsString()
  metaKeywords?: string;

  @ApiPropertyOptional({
    type: () => [CreateCollectionRuleDto],
    description:
      'Replaces all existing rules, conditions, references, and derived membership.',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCollectionRuleDto)
  collectionRules?: CreateCollectionRuleDto[];
}

