import { MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import slugify from 'slugify';
import { IUser } from './user_model.js';
import { Brand } from './brand_model.js';
import { Category } from './category_model.js';
// cSpell:ignore maxlength

@Schema({
  timestamps: true,
  strictQuery: true,
  id: false, // _id is enough, don't add a second id to the response
  toJSON: { virtuals: true }, // send finalPrice in the response
})
export class Product {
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
    default: function (this: Product) {
      return slugify(this.name, { replacement: '-', trim: true, lower: true }); // if name is Ama zon, slug will be amazon
    },
  })
  slug: string;

  @Prop({
    type: String,
    required: true,
    minlength: 3,
    maxlength: 500,
    trim: true,
  })
  description: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: Brand.name })
  brandId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: Category.name })
  categoryId: Types.ObjectId;

  @Prop({ type: String })
  mainImage: string;

  @Prop({ type: [String] })
  subImages: string[];

  @Prop({ type: Number, required: true, min: 0 })
  price: number;

  // Percentage: 20 means 20% off. price always keeps the original price.
  @Prop({ type: Number, min: 0, max: 100, default: 0 })
  discount: number;

  @Prop({ type: Number, required: true })
  stock: number;

  @Prop({ type: Number })
  rateNumber: number;

  @Prop({ type: Number })
  rateAvg: number;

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

export const ProductSchema = SchemaFactory.createForClass(Product); // to build the schema for the IProduct class

// Price after discount. Calculated on read, not stored in the database.
ProductSchema.virtual('finalPrice').get(function () {
  const finalPrice = this.price - (this.price * (this.discount ?? 0)) / 100;
  return Math.round(finalPrice * 100) / 100; // 2 decimal places
});

// The name is unique among products that are not deleted, so a deleted name can be used again
ProductSchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
);

export type ProductDocument = HydratedDocument<Product>; // to define the type for the document returned by Mongoose
export const ProductModel = MongooseModule.forFeature([
  // to register the schema with Mongoose
  { name: Product.name, schema: ProductSchema },
]);
