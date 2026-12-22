import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  brandFeaturedEnum,
  brandStatusEnum,
  type BrandFeatured,
  type BrandStatus,
} from '../../database/schema/brand.schema.js';

export class CreateBrandDto {
  @ApiProperty({
    example: 'Apple',
    description: 'Brand display name',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty({ message: 'Brand name is required' })
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({
    example: '/uploads/apple-logo.png',
    description: 'Optional URL or path to brand logo',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  logo?: string | null;

  @ApiPropertyOptional({
    example: 'https://www.apple.com',
    description: 'Optional brand website URL',
    nullable: true,
  })
  @IsOptional()
  @ValidateIf(
    (_, value) => value !== null && value !== undefined && value !== '',
  )
  @IsUrl(
    { require_protocol: true },
    { message: 'siteUrl must be a valid URL (including http:// or https://)' },
  )
  siteUrl?: string | null;

  @ApiPropertyOptional({
    enum: brandStatusEnum.enumValues,
    default: 'active',
    description: 'Brand status (active or inactive)',
  })
  @IsOptional()
  @IsEnum(brandStatusEnum.enumValues, {
    message: 'status must be either active or inactive',
  })
  status?: BrandStatus;

  @ApiPropertyOptional({
    enum: brandFeaturedEnum.enumValues,
    default: 'standard',
    description: 'Brand featured flag (featured or standard)',
  })
  @IsOptional()
  @IsEnum(brandFeaturedEnum.enumValues, {
    message: 'featured must be either featured or standard',
  })
  featured?: BrandFeatured;
}
