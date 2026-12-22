import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({
    example: 'Electronics',
    description: 'Category title',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty({ message: 'Category title is required' })
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    example: 'https://example.com/electronics.png',
    description: 'Category image URL or resource path',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  image?: string | null;

  @ApiPropertyOptional({
    example: '#3B82F6',
    description: 'Category hex color or theme code',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  color?: string | null;

  @ApiPropertyOptional({
    example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    description: 'Parent category UUID (omit or null for root category)',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsUUID('all', { message: 'parentId must be a valid UUID' })
  parentId?: string | null;

  @ApiPropertyOptional({
    example: 0,
    description: 'Hierarchy depth (auto-calculated by the server from parentId)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  layer?: number;

  @ApiPropertyOptional({
    example: 'Electronics | Dunia Express',
    description: 'SEO meta title',
    maxLength: 255,
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  @MaxLength(255)
  metaTitle?: string | null;

  @ApiPropertyOptional({
    example: 'Shop the best electronics online.',
    description: 'SEO meta description',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  metaDescription?: string | null;

  @ApiPropertyOptional({
    example: 'electronics, gadgets, tech',
    description: 'SEO meta keywords',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  metaKeywords?: string | null;
}
