import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CategoryController } from './category.controller.js';
import { CategoryService } from './category.service.js';
import { UserModel } from '../../DB/models/user_model.js';
import { userRepository } from '../../DB/repositories/user.repository.js';
import { TokenService } from '../../common/services/token.services.js';
import { s3Service } from '../../common/services/s3.service.js';
import { categoryRepository } from '../../DB/repositories/category.repository.js';
import { brandRepository } from '../../DB/repositories/brand.repository.js';
import { BrandModel } from '../../DB/models/brand_model.js';
import { CategoryModel } from '../../DB/models/category_model.js';

@Module({
  // UserModel + userRepository + TokenService + JwtService are needed by AuthenticationGuard
  imports: [CategoryModel, UserModel,BrandModel],
  controllers: [CategoryController],
  providers: [
    CategoryService,
    categoryRepository,
    userRepository,
    TokenService,
    JwtService,
    s3Service,
    brandRepository,
  ],
})
export class CategoryModule {}
