import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CartController } from './cart.controller.js';
import { CartService } from './cart.service.js';
import { CartModel } from '../../DB/models/cart_model.js';
import { ProductModel } from '../../DB/models/product_model.js';
import { UserModel } from '../../DB/models/user_model.js';
import { CartRepository } from '../../DB/repositories/cart.repository.js';
import { productRepository } from '../../DB/repositories/product.repository.js';
import { userRepository } from '../../DB/repositories/user.repository.js';
import { TokenService } from '../../common/services/token.services.js';

@Module({
  imports: [CartModel, ProductModel, UserModel],
  controllers: [CartController],
  providers: [
    CartService,
    CartRepository,
    productRepository,
    userRepository,
    TokenService,
    JwtService,
  ],
})
export class CartModule {}
