import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import {
  PRODUCT_STATUS_VALUES,
  PRODUCT_TYPE_VALUES,
  type ProductStatusValue,
  type ProductTypeValue,
} from './create-product.dto.js';

export const SORT_ORDER_VALUES = ['asc', 'desc'] as const;
export type SortOrderValue = (typeof SORT_ORDER_VALUES)[number];

export class QueryProductDto {
  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    example: 'eyJjcmVhdGVkQXQiOiIyMDI2LTEyLTI2VDE2OjAwOjAwLjAwMFoiLCJpZCI6IjEyMyJ9',
    description: 'Opaque cursor for cursor-based pagination',
  })
  @IsOptional()
  @IsString()
  cursor?: string;

  @ApiPropertyOptional({
    example: 'sneakers',
    description: 'Search title/description',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: PRODUCT_STATUS_VALUES })
  @IsOptional()
  @IsEnum(PRODUCT_STATUS_VALUES)
  status?: ProductStatusValue;

  @ApiPropertyOptional({ enum: PRODUCT_TYPE_VALUES })
  @IsOptional()
  @IsEnum(PRODUCT_TYPE_VALUES)
  productType?: ProductTypeValue;

  @ApiPropertyOptional({ example: 'c66922b9-e4a8-4ce6-9922-a9b0c74f518a' })
  @IsOptional()
  @IsUUID('4')
  userId?: string;

  @ApiPropertyOptional({ example: 'c66922b9-e4a8-4ce6-9922-a9b0c74f518a' })
  @IsOptional()
  @IsUUID('4')
  brandId?: string;

  @ApiPropertyOptional({ example: 'c66922b9-e4a8-4ce6-9922-a9b0c74f518a' })
  @IsOptional()
  @IsUUID('4')
  categoryId?: string;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'Filter by product type ID',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productTypeId?: number;

  @ApiPropertyOptional({
    example: 5000,
    minimum: 0,
    description: 'Minimum product variant regular price',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({
    example: 50000,
    minimum: 0,
    description: 'Maximum product variant regular price',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({
    example: 'createdAt',
    description: 'Field to sort by',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ enum: SORT_ORDER_VALUES, default: 'desc' })
  @IsOptional()
  @IsEnum(SORT_ORDER_VALUES)
  sortOrder?: SortOrderValue = 'desc';
}
