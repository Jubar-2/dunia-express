import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  brandFeaturedEnum,
  brandStatusEnum,
  type BrandFeatured,
  type BrandStatus,
} from '../../database/schema/brand.schema.js';

export class QueryBrandDto {
  @ApiPropertyOptional({
    description: 'Search filter matching brand name',
    example: 'apple',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: brandStatusEnum.enumValues,
    description: 'Filter brands by status (active or inactive)',
  })
  @IsOptional()
  @IsEnum(brandStatusEnum.enumValues, {
    message: 'status must be either active or inactive',
  })
  status?: BrandStatus;

  @ApiPropertyOptional({
    enum: brandFeaturedEnum.enumValues,
    description: 'Filter brands by featured status (featured or standard)',
  })
  @IsOptional()
  @IsEnum(brandFeaturedEnum.enumValues, {
    message: 'featured must be either featured or standard',
  })
  featured?: BrandFeatured;

  @ApiPropertyOptional({
    description: 'Page number for pagination',
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    enum: ['name', 'status', 'featured', 'createdAt', 'updatedAt', 'productsCount'],
    default: 'name',
    description: 'Field to sort by',
  })
  @IsOptional()
  @IsIn(['name', 'status', 'featured', 'createdAt', 'updatedAt', 'productsCount'])
  sortBy?: 'name' | 'status' | 'featured' | 'createdAt' | 'updatedAt' | 'productsCount';

  @ApiPropertyOptional({
    enum: ['asc', 'desc'],
    default: 'asc',
    description: 'Sort order',
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
