import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
  MaxLength,
  Min,
} from 'class-validator';

export class ProductVariantOptionValueDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  value: string;
}

export class ProductVariantUnitPriceDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  totalAmount: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  baseMeasureAmount: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  unit: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  subUnit: string;
}

export class CreateProductVariantDto {
  @ApiPropertyOptional({ description: 'Existing variant ID for updates' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id?: number;

  @ApiPropertyOptional({ description: 'Location receiving this variant inventory' })
  @IsOptional()
  @IsUUID('4')
  locationId?: string;

  @ApiPropertyOptional({ example: 25, description: 'Initial on-hand inventory' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  onHand?: number;

  @ApiPropertyOptional({
    example: 'NIKE-AIR-42',
    description: 'Unique SKU for variant',
    maxLength: 100,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sku?: string | null;

  @ApiPropertyOptional({
    example: '012345678905',
    description: 'Barcode (ISBN, UPC, GTIN, etc.) for variant',
    maxLength: 100,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  barcode?: string | null;

  @ApiProperty({
    example: 120.0,
    description: 'Variant price',
    minimum: 0,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @ApiPropertyOptional({
    example: 140.0,
    description: 'Variant compare at price (MSRP/regular price)',
    minimum: 0,
  })
  @Transform(({ value }) => {
    if (value === '' || value === undefined) return undefined;
    if (value === null) return null;
    return Number(value);
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  compareAtPrice?: number | null;

  @ApiPropertyOptional({
    example: 25,
    description: 'In-stock inventory quantity',
    minimum: 0,
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  quantity?: number;

  @ApiPropertyOptional({
    example: 12.5,
    description: 'Optional variant cost amount',
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  buyAmount?: number;

  @ApiPropertyOptional({
    example: 3.25,
    description: 'Tax amount for this variant',
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  taxAmount?: number;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/variant.jpg',
    description: 'Variant-specific image URL',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  image?: string | null;

  @ApiPropertyOptional({ example: 'Blue size M front view' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  altText?: string;

  @ApiPropertyOptional({
    type: [ProductVariantOptionValueDto],
    description: 'Selected option values for this variant',
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ProductVariantOptionValueDto)
  optionValues?: ProductVariantOptionValueDto[];

  @ApiPropertyOptional({ type: ProductVariantUnitPriceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProductVariantUnitPriceDto)
  unitPrice?: ProductVariantUnitPriceDto | null;
}
