import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';


export class CreateBrandDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(30)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  slogan: string;
}

// Every field is optional on update, but an empty body {} is rejected

export class UpdateBrandDto extends PartialType(CreateBrandDto) {}
