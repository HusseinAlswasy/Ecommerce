import {
  MongooseModule,
  Prop,
  Schema,
  SchemaFactory,
  Virtual,
} from '@nestjs/mongoose';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { number } from 'zod';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true, strictQuery: true })
export class IUser {
  @Prop({
    type: String,
    required: true,
    minlength: 3,
    maxlength: 20,
    trim: true,
  })
  fName: string;
  @Prop({
    type: String,
    required: true,
    minlength: 3,
    maxlength: 20,
    trim: true,
  })
  lName: string;
  @Prop({ type: String, required: true, unique: true, trim: true })
  email: string;
  @Prop({ type: String, required: true, trim: true })
  password: string;
  @Prop({ type: number, required: true, min: 3, max: 4 })
  age: number;
  @Prop({ type: String })
  phone?: string;
  @Prop({ type: String, enum: RoleEnum, default: RoleEnum.USER })
  role?: RoleEnum;
  @Prop({ type: Boolean })
  confirmed?: boolean;
}

export const UserSchema = SchemaFactory.createForClass(IUser);  // to build the schema for the IUser class
export type UserDocument = HydratedDocument<IUser>; // to define the type for the document returned by Mongoose
export const UserModel = MongooseModule.forFeature([  // to register the schema with Mongoose
  { name: IUser.name, schema: UserSchema },
]);
