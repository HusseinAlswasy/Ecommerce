import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";
import { Brand } from "../models/brand_model.js";
import { dataBaseRepository } from "./base.repository.js";
import { Category } from "../models/category_model.js";

@Injectable()
export class categoryRepository extends dataBaseRepository<Category> {
  constructor(@InjectModel(Category.name) CategoryModel: Model<Category>) {
    super(CategoryModel);
  }
}
