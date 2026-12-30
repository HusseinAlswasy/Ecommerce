import { MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaType, SchemaTypes, Types } from 'mongoose';
import { IUser } from './user_model.js';
import { Product } from './product_model.js';

@Schema({ timestamps: true, strictQuery: true })
export class CartProduct {
  @Prop({
    type: Number,
    required: true,
  })
  finalPrice: number;
  @Prop({
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: '{VALUE} is not an integer value',
    }
  })
  quantity: number;
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: Product.name })
  productId: Types.ObjectId;
}

@Schema({ timestamps: true, strictQuery: true })
export class Cart {
  @Prop({
    type: [CartProduct],
    required: true,
  })
  products: CartProduct[];
  @Prop({
    type: SchemaTypes.ObjectId,
    required: true,
    ref: IUser.name,
    unique: true,
  })
  createdBy: Types.ObjectId;
  @Prop({
    type: Number,
    required: true,
  })
  subTotal: number;
}

export const CartSchema = SchemaFactory.createForClass(Cart); // to build the schema for the ICart class

CartSchema.pre('validate', function () {
  const cart = this as Cart;
  cart.subTotal = cart.products.reduce(
    (total, product) => total + product.finalPrice * product.quantity,
    0,
  );
});
export type CartDocument = HydratedDocument<Cart>; // to define the type for the document returned by Mongoose
export const CartModel = MongooseModule.forFeature([
  // to register the schema with Mongoose
  { name: Cart.name, schema: CartSchema },
]);
