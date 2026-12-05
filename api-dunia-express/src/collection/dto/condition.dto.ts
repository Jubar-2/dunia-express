import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export enum CollectionTargetType {
  PRODUCT = 'PRODUCT',
  VARIANT = 'VARIANT',
  COLLECTION = 'COLLECTION',
}

export class ConditionDto {
  @ApiProperty({
    description: 'Condition attribute UUID (from conditions_attributes)',
    example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  })
  @IsString()
  @IsNotEmpty()
  attributeId: string;

  @ApiProperty({
    description: 'Condition operator UUID (from conditions_operator)',
    example: 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22',
  })
  @IsString()
  @IsNotEmpty()
  operatorId: string;

  @ApiProperty({
    description: 'Value to compare against attribute',
    example: 'iPhone 15',
  })
  @IsString()
  @IsNotEmpty()
  value: string;
}
