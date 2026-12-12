import { Model } from "mongoose";
import { IUser } from "../models/user_model.js";
import { InjectModel } from "@nestjs/mongoose";
import { dataBaseRepository } from "./base.repository.js";
import { Injectable } from "@nestjs/common";

@Injectable()
export class userRepository extends dataBaseRepository<IUser> {
  constructor(@InjectModel(IUser.name) UserModel: Model<IUser>) {
    super(UserModel);
  }
}
