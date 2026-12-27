import { MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import slugify from 'slugify';
import { IUser } from './user_model.js';

@Schema({ timestamps: true, strictQuery: true })
export class Brand {
  @Prop({
    type: String,
    required: true,
    minlength: 3,
    maxlength: 30,
    trim: true,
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

  @Prop({ type: Types.ObjectId, required: true, ref: IUser.name })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: IUser.name })
  updatedBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: IUser.name })
  deletedBy?: Types.ObjectId;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const BrandSchema = SchemaFactory.createForClass(Brand); // to build the schema for the IBrand class

// The name is unique among documents that are not deleted, so a deleted name can be used again
BrandSchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
);

export type BrandDocument = HydratedDocument<Brand>; // to define the type for the document returned by Mongoose
export const BrandModel = MongooseModule.forFeature([
  // to register the schema with Mongoose
  { name: Brand.name, schema: BrandSchema },
]);
