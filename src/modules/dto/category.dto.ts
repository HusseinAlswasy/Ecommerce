import {
    ArrayUnique,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  Validate,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { Types } from 'mongoose';
import { validateIds } from '../../common/decorator/at-least-one.decorator.js';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(30)
  name: string;

  //   @IsString()
  //   @IsNotEmpty()
  //   @MinLength(3)
  //   slogan: string;
  @ArrayUnique()
  @Validate(validateIds)
  brand: Types.ObjectId[];
}

// Every field is optional on update, but an empty body {} is rejected
export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
