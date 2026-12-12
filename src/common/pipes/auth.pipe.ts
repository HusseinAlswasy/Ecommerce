import {
  ArgumentMetadata,
  HttpException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

import { ZodType } from 'zod';

@Injectable()
export class ValidationPipeCustom implements PipeTransform {
  constructor(private schema: ZodType) {}

  transform(value: any, metadata: ArgumentMetadata) {
    const { success, error } = this.schema.safeParse(value);

    if (!success) {
      throw new HttpException(
        {
          message: 'validation error',
          error: error.issues.map((issue) => ({
            path: issue.path,
            message: issue.message,
          })),
        },
        400,
      );
    }

    return value;
  }
}



@ValidatorConstraint({ name: 'MatchPassword', async: false })
export class MatchPassword implements ValidatorConstraintInterface {
  validate(cPassword: string, args: ValidationArguments): boolean {
    const object = args.object as { password: string };

    return cPassword === object.password;
  }

  defaultMessage(args: ValidationArguments): string {
    return 'Confirm password must match the password';
  }
}
