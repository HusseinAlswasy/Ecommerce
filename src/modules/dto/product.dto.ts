import {
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  Validate,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { Types } from 'mongoose';
import { Type } from 'class-transformer';
import { PaginationDto } from './pagination.dto.js';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(30)
  name: string;

  @IsMongoId()
  @IsNotEmpty()
  brandId: Types.ObjectId;

  @IsMongoId()
  @IsNotEmpty()
  categoryId: Types.ObjectId;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  description: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock: number;

  // Percentage: 20 means 20% off
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  discount?: number;
}

// Every field is optional on update, but an empty body {} is rejected

export class UpdateProductDto extends PartialType(CreateProductDto) {}

// Query params of GET /products?page=1&limit=10
export class GetProductsDto extends PaginationDto {}
