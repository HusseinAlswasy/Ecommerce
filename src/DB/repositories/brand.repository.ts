import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";
import { Brand } from "../models/brand_model.js";
import { dataBaseRepository } from "./base.repository.js";

@Injectable()
export class brandRepository extends dataBaseRepository<Brand> {
  constructor(@InjectModel(Brand.name) BrandModel: Model<Brand>) {
    super(BrandModel);
  }
}
