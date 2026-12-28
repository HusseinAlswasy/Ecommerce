import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";
import { dataBaseRepository } from "./base.repository.js";
import { Product } from "../models/product_model.js";

@Injectable()
export class productRepository extends dataBaseRepository<Product> {
  constructor(@InjectModel(Product.name) ProductModel: Model<Product>) {
    super(ProductModel);
  }
}
