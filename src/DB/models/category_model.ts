import { MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import slugify from 'slugify';
import { IUser } from './user_model.js';

// cSpell:ignore maxlength

@Schema({ timestamps: true, strictQuery: true })
export class Category {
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
    default: function (this: Category) {
      return slugify(this.name, { replacement: '-', trim: true, lower: true }); // if name is Ama zon, slug will be amazon
    },
  })
  slug: string;
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Brand' })
  brands: Types.ObjectId[];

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

export const CategorySchema = SchemaFactory.createForClass(Category); // to build the schema for the ICategory class

// The name is unique among documents that are not deleted, so a deleted name can be used again
CategorySchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
);

export type CategoryDocument = HydratedDocument<Category>; // to define the type for the document returned by Mongoose
export const CategoryModel = MongooseModule.forFeature([
  // to register the schema with Mongoose
  { name: Category.name, schema: CategorySchema },
]);
