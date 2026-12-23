import {
    ArrayUnique,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  Validate,
} from 'class-validator';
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
