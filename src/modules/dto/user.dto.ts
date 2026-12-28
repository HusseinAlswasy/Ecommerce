import {
  IsString,
  IsInt,
  Length,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsEmail,
  Allow,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
  IsNumber,
  Min,
  IsOptional,
  Matches,
} from 'class-validator';
import * as z from 'zod';
import { Type } from 'class-transformer';
import { MatchPassword } from '../../common/pipes/auth.pipe.js';

export class SignUpDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(20)
  fName: string;
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(20)
  lName: string;
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email: string;
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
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

export class EmailDto {
  @IsEmail()
  email: string;
}

export class ConfirmEmailDto extends EmailDto {
  @Matches(/^\d{6}$/, { message: 'otp must be 6 digits' })
  otp: string;
}

export class ResetPasswordDto extends ConfirmEmailDto {
  @IsString()
  @MinLength(8)
  password: string;

  @Validate(MatchPassword)
  cPassword: string;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  oldPassword: string;

  @IsString()
  @MinLength(8)
  password: string;

  @Validate(MatchPassword)
  cPassword: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refresh_Token: string;
}

// Email and password are not here: the password has its own endpoint
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  fName?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  lName?: string;

  @IsOptional()
  @Type(() => Number) // form-data sends numbers as text
  @IsNumber()
  @Min(20)
  age?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;
}
// export const signUpSchema = z.strictObject({
//     fName: z.string().min(3),
//     lName:z.string(),
//     email:z.string().email(),
//     password:z.string()

// })
