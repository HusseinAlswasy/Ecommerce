import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";
import { dataBaseRepository } from "./base.repository.js";
import { Cart } from "../models/cart_model.js";

@Injectable()
export class CartRepository extends dataBaseRepository<Cart> {
  constructor(@InjectModel(Cart.name) CartModel: Model<Cart>) {
    super(CartModel);
  }
}
