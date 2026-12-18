import { MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { number } from 'zod';
import { HydratedDocument, Types } from 'mongoose';
import { User } from '../../common/decorator/user.decorator.js';
import { da } from 'zod/locales';
import slugify from 'slugify';

@Schema({ timestamps: true, strictQuery: true })
export class Brand {
  @Prop({
    type: String,
    required: true,
    minlength: 3,
    maxlength: 30,
    trim: true,
    unique: true,
  })
  name: string;
  @Prop({
    type: String,
    default(this: Brand) {
      return slugify(this.name, { replacement: '-', trim: true, lower: true }); // if name is Ama zon, slug will be amazon
    },
  })
  slug: string;
  @Prop({
    type: String,
    required: true,
    minlength: 3,
    trim: true,
  })
  slogan: string;

  @Prop({ type: String, required: true })
  logo: string;

  @Prop({ type: Types.ObjectId, required: true, ref: User.name })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: User.name })
  updatedBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: User.name })
  deletedBy: Types.ObjectId;

  @Prop({ type: Date })
  deletedAt: Date;
}

export const BrandSchema = SchemaFactory.createForClass(Brand); // to build the schema for the IBrand class
export type BrandDocument = HydratedDocument<Brand>; // to define the type for the document returned by Mongoose
export const BrandModel = MongooseModule.forFeature([
  // to register the schema with Mongoose
  { name: Brand.name, schema: BrandSchema },
]);
