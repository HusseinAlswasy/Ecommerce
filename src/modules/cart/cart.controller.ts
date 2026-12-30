import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import type { UserDocument } from '../../DB/models/user_model.js';
import { User } from '../../common/decorator/user.decorator.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { CartService } from './cart.service.js';
import { AddToCartDto, UpdateCartDto } from '../dto/cart.dto.js';

// Every route works on the cart of the logged-in user
@Controller('cart')
@Auth()
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post()
  addToCart(@Body() body: AddToCartDto, @User() user: UserDocument) {
    return this.cartService.addToCart(body, user);
  }

  @Get()
  getCart(@User() user: UserDocument) {
    return this.cartService.getCart(user);
  }

  @Patch(':productId')
  updateCart(
    @Param('productId') productId: string,
    @Body() body: UpdateCartDto,
    @User() user: UserDocument,
  ) {
    return this.cartService.updateCart(productId, body, user);
  }

  @Delete(':productId')
  removeFromCart(
    @Param('productId') productId: string,
    @User() user: UserDocument,
  ) {
    return this.cartService.removeFromCart(productId, user);
  }
}
