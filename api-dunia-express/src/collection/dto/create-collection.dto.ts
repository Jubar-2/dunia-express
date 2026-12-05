import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateCollectionRuleDto } from './collectionRule.dto.js';

export class CreateCollectionDto {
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
    example: 'DRAFT',
    description: 'Collection publication status',
    default: 'DRAFT',
  })
  @IsOptional()
  @IsString()
  status?: string;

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

