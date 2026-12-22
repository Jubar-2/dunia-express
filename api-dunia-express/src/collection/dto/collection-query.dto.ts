import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import {
  collectionStatusEnum,
  type CollectionStatus,
} from '../../database/schema/collections.schema.js';

export class CollectionQueryDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    description: 'Page number for pagination',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    description: 'Number of items per page (maximum 100)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    example: 'summer',
    description: 'Case-insensitive search by collection title or description',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: collectionStatusEnum.enumValues,
    example: 'ACTIVE',
    description: 'Filter collections by publication status',
  })
  @IsOptional()
  @IsEnum(collectionStatusEnum.enumValues, {
    message: 'status must be ACTIVE, DRAFT, or ARCHIVED',
  })
  status?: CollectionStatus;
}

