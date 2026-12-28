import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateCollectionDto {
  @ApiPropertyOptional({ type: [Number], description: 'Product IDs to associate with the collection' })
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  productIds?: number[];

  @ApiPropertyOptional({ type: [Number], description: 'Variant IDs to manually associate with the collection' })
  @IsOptional()
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  variantIds?: number[];

  @ApiPropertyOptional({ type: [String], description: 'Existing collections to include as sources' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  collectionIds?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Existing collections to exclude from automatic membership' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  excludedCollectionIds?: string[];

  @ApiProperty({
    example: 'Summer Electronics',
    description: 'Collection title',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    example: 'Curated summer deals and popular gadgets',
    description: 'Collection description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/images/summer-banner.png',
    description: 'Collection banner or thumbnail image URL',
  })
  @IsOptional()
  @IsString()
  thumbnail?: string;

  @ApiPropertyOptional({
    enum: collectionStatusEnum.enumValues,
    example: 'ACTIVE',
    description: 'Collection publication status',
    default: 'ACTIVE',
  })
  @IsOptional()
  @IsEnum(collectionStatusEnum.enumValues, {
    message: 'status must be ACTIVE, DRAFT, or ARCHIVED',
  })
  status?: CollectionStatus;

  @ApiPropertyOptional({
    type: () => [CreateCollectionRuleDto],
    description: 'Optional dynamic collection rules to create with collection',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCollectionRuleDto)
  collectionRules?: CreateCollectionRuleDto[];
}

