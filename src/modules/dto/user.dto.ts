import {
  IsString,
  IsInt,
  Length,
  IsNotEmpty,
  MinLength,
  IsEmail,
  Allow,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
  IsNumber,
  Min,
  IsOptional,
} from 'class-validator';
import * as z from 'zod';
import { MatchPassword } from '../../common/pipes/auth.pipe.js';

export class SignUpDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  fName: string;
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  lName: string;
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email: string;
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  password: string;
  @Validate(MatchPassword)
  cPassword: string;
  @IsNumber()
  @IsNotEmpty()
  @Min(20)
  age: number;
 @IsOptional()
  phone?: string;
}

export class SignInDto {

  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email: string;
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  password: string;
}
// export const signUpSchema = z.strictObject({
//     fName: z.string().min(3),
//     lName:z.string(),
//     email:z.string().email(),
//     password:z.string()

// })
