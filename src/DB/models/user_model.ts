import {
  MongooseModule,
  Prop,
  Schema,
  SchemaFactory,
  Virtual,
} from '@nestjs/mongoose';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { HydratedDocument } from 'mongoose';

@Schema({
  timestamps: true,
  strictQuery: true,
  toJSON: {
    // Never send the password hash or the token version in a response
    transform: (_doc, ret: Record<string, any>) => {
      delete ret.password;
      delete ret.tokenVersion;
      return ret;
    },
  },
})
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
  // lowercase also applies to queries, so Ali@x.com finds ali@x.com
  @Prop({
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  })
  email: string;
  @Prop({ type: String, required: true, trim: true })
  password: string;
  @Prop({ type: Number, required: true, min: 20 })
  age: number;
  @Prop({ type: String })
  phone?: string;
  @Prop({ type: String, enum: RoleEnum, default: RoleEnum.USER })
  role?: RoleEnum;
  @Prop({ type: Boolean, default: false })
  confirmed?: boolean;
  @Prop({ type: String })
  avatar?: string;
  // Goes up when the password changes; tokens with an older number are rejected
  @Prop({ type: Number, default: 0 })
  tokenVersion?: number;
}

export const UserSchema = SchemaFactory.createForClass(IUser);  // to build the schema for the IUser class
export type UserDocument = HydratedDocument<IUser>; // to define the type for the document returned by Mongoose
export const UserModel = MongooseModule.forFeature([  // to register the schema with Mongoose
  { name: IUser.name, schema: UserSchema },
]);
