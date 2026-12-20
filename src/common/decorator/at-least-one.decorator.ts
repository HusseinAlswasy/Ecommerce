import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

// Class decorator: the body must contain at least one of the given fields.
// Useful for update DTOs where every field is optional, so {} would pass otherwise.
//   @AtLeastOne(['name', 'slogan'])
//   export class UpdateBrandDto { ... }
export function AtLeastOne(
  requiredFields: string[],
  validationOptions?: ValidationOptions,
) {
  return function (constructor: Function) {
    registerDecorator({
      name: 'AtLeastOne',
      target: constructor,
      propertyName: '', // not tied to one field: it checks the whole object
      constraints: requiredFields,
      options: validationOptions,
      validator: {
        validate(_value: any, args: ValidationArguments) {
          // args.object is the whole request body
          const body = args.object as Record<string, any>;
          return args.constraints.some(
            (field) => body[field] !== undefined && body[field] !== '',
          );
        },
        defaultMessage(args: ValidationArguments) {
          return `At least one of these fields is required: ${args.constraints.join(', ')}`;
        },
      },
    });
  };
}
