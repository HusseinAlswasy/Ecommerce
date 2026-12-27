import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ProductController } from './product.controller.js';
import { ProductService } from './product.service.js';
import { ProductModel } from '../../DB/models/product_model.js';
import { UserModel } from '../../DB/models/user_model.js';
import { productRepository } from '../../DB/repositories/product.repository.js';
import { userRepository } from '../../DB/repositories/user.repository.js';
import { TokenService } from '../../common/services/token.services.js';
import { s3Service } from '../../common/services/s3.service.js';
import { BrandModel } from '../../DB/models/brand_model.js';
import { CategoryModel } from '../../DB/models/category_model.js';
import { brandRepository } from '../../DB/repositories/brand.repository.js';
import { categoryRepository } from '../../DB/repositories/category.repository.js';

@Module({
  imports: [ProductModel, UserModel, BrandModel, CategoryModel],
  controllers: [ProductController],
  providers: [
    ProductService,
    productRepository,
    userRepository,
    TokenService,
    JwtService,
    s3Service,
    brandRepository,
    categoryRepository,
  ],
})
export class ProductModule {}
