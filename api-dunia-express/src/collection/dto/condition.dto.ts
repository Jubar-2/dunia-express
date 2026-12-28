import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Min } from 'class-validator';

export enum CollectionTargetType {
  PRODUCT = 'PRODUCT',
  VARIANT = 'VARIANT',
  COLLECTION = 'COLLECTION',
}

export class ConditionDto {
  @ApiProperty({
    description: 'Condition attribute ID (from conditions_attributes)',
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  attributeId: number;

  @ApiProperty({
    description: 'Condition operator ID (from conditions_operator)',
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  operatorId: number;

  @ApiProperty({
    description: 'Value to compare against attribute',
    example: 'iPhone 15',
  })
  @IsString()
  value: string;
}
