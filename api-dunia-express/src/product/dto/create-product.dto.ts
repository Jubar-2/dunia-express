import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CreateProductVariantDto } from './create-product-variant.dto.js';
import { CreateProductImageDto } from './create-product-image.dto.js';

const emptyToUndefined = () =>
  Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  );

export const PRODUCT_STATUS_VALUES = ['ACTIVE', 'DRAFT', 'ARCHIVED'] as const;
export type ProductStatusValue = (typeof PRODUCT_STATUS_VALUES)[number];

export const PRODUCT_TYPE_VALUES = ['DIGITAL', 'PHYSICAL'] as const;
export type ProductTypeValue = (typeof PRODUCT_TYPE_VALUES)[number];

export class CreateProductDto {
  @ApiPropertyOptional({
    example: 'Nike Air Max 90',
    description: 'Product display title',
    minLength: 2,
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    example: 'nike-air-max-90',
    description: 'Unique URL slug (auto-generated from title if omitted)',
    maxLength: 255,
  })
  @emptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  slug?: string;

  @ApiPropertyOptional({
    example: 'Iconic running shoes engineered with maximum cushioning.',
    description: 'Detailed description in plain text or markdown',
  })
  @emptyToUndefined()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: 129.99,
    description: 'Standard product regular price',
    minimum: 0.01,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  price?: number;

  /** @deprecated Use price; retained for older create clients. */
  @ApiPropertyOptional({ example: 129.99, deprecated: true })
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) return undefined;
    return Number(value);
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  regularPrice?: number;

  @ApiPropertyOptional({
    example: 99.99,
    description: 'Discounted promotional offer price',
    minimum: 0,
  })
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) return undefined;
    return Number(value);
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  compareAtPrice?: number;

  /** @deprecated Use compareAtPrice; retained for older create clients. */
  @ApiPropertyOptional({ example: 99.99, deprecated: true })
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) return undefined;
    return Number(value);
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  offerPrice?: number;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sku?: string | null;

  @ApiPropertyOptional({
    example: false,
    description: 'Mark product as featured on the storefront',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @ApiPropertyOptional({
    enum: PRODUCT_STATUS_VALUES,
    default: 'DRAFT',
    description: 'Publication status',
  })
  @IsOptional()
  @IsEnum(PRODUCT_STATUS_VALUES, {
    message: `Status must be one of: ${PRODUCT_STATUS_VALUES.join(', ')}`,
  })
  status?: ProductStatusValue = 'DRAFT';

  @ApiPropertyOptional({
    example: 1,
    description: 'Optional product type ID referencing product_types.id',
    minimum: 1,
  })
  @Transform(({ value }) => {
    if (value === '' || value === undefined) return undefined;
    if (value === null) return null;
    return Number(value);
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  productTypeId?: number | null;

  @ApiPropertyOptional({
    enum: PRODUCT_TYPE_VALUES,
    default: 'PHYSICAL',
    description: 'Product type',
  })
  @IsOptional()
  @IsEnum(PRODUCT_TYPE_VALUES, {
    message: `Product type must be one of: ${PRODUCT_TYPE_VALUES.join(', ')}`,
  })
  productType?: ProductTypeValue = 'PHYSICAL';

  @ApiPropertyOptional({
    example: 'c66922b9-e4a8-4ce6-9922-a9b0c74f518a',
    description: 'UUID of associated Brand',
  })
  @emptyToUndefined()
  @IsOptional()
  @IsUUID('4', { message: 'brandId must be a valid UUID' })
  brandId?: string;

  @ApiPropertyOptional({
    example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    description: 'UUID of associated Category',
  })
  @emptyToUndefined()
  @IsOptional()
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  categoryId?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'],
    description: 'List of associated Collection UUIDs',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', {
    each: true,
    message: 'Each collectionId must be a valid UUID',
  })
  collectionIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    example: ['running', 'sneakers'],
    description: 'List of tag values or existing tagList UUIDs',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true, message: 'Each tag must be a string' })
  @MaxLength(255, { each: true })
  tags?: string[];

  @ApiPropertyOptional({
    type: [CreateProductVariantDto],
    description: 'List of product SKU variants',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductVariantDto)
  variants?: CreateProductVariantDto[];

  @ApiPropertyOptional({
    type: [CreateProductImageDto],
    description: 'List of product gallery images',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductImageDto)
  images?: CreateProductImageDto[];

  @ApiPropertyOptional({
    example: 'Buy Nike Air Max 90 Online | Best Prices',
    description: 'SEO Meta Title',
    maxLength: 255,
  })
  @emptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  metaTitle?: string;

  @ApiPropertyOptional({
    example: 'Shop authentic Nike Air Max 90 sneakers with free shipping.',
    description: 'SEO Meta Description',
  })
  @emptyToUndefined()
  @IsOptional()
  @IsString()
  metaDescription?: string;

  @ApiPropertyOptional({
    example: 'shoes, running, nike, air max',
    description: 'SEO Meta Keywords',
  })
  @emptyToUndefined()
  @IsOptional()
  @IsString()
  metaKeywords?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/products/nike-air-max-90',
    description: 'Canonical URL',
  })
  @emptyToUndefined()
  @IsOptional()
  @IsUrl({}, { message: 'canonicalUrl must be a valid URL' })
  canonicalUrl?: string;

  @ApiPropertyOptional({
    example: 'Nike Air Max 90 - Premium Running Shoes',
    description: 'Open Graph Title',
    maxLength: 255,
  })
  @emptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  ogTitle?: string;

  @ApiPropertyOptional({
    example: 'Discover the latest Nike Air Max 90 collection.',
    description: 'Open Graph Description',
  })
  @emptyToUndefined()
  @IsOptional()
  @IsString()
  ogDescription?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/images/og-air-max-90.jpg',
    description: 'Open Graph Image URL',
  })
  @emptyToUndefined()
  @IsOptional()
  @IsUrl({}, { message: 'ogImage must be a valid URL' })
  ogImage?: string;
}
