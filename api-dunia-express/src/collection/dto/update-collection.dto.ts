import { ApiPropertyOptional } from '@nestjs/swagger';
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

export class UpdateCollectionDto {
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
    example: 'ACTIVE',
    description: 'Updated collection status (e.g. ACTIVE, DRAFT, ARCHIVED)',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    type: () => [CreateCollectionRuleDto],
    description:
      'If provided, replaces all existing rules and conditions. If omitted, existing rules remain unchanged.',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCollectionRuleDto)
  collectionRules?: CreateCollectionRuleDto[];
}

