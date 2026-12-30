import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { CartRepository } from '../../DB/repositories/cart.repository.js';
import { productRepository } from '../../DB/repositories/product.repository.js';
import type { CartDocument } from '../../DB/models/cart_model.js';
import type { ProductDocument } from '../../DB/models/product_model.js';
import type { UserDocument } from '../../DB/models/user_model.js';
import { AddToCartDto, UpdateCartDto } from '../dto/cart.dto.js';

@Injectable()
export class CartService {
  constructor(
    private readonly cartRepo: CartRepository,
    private readonly productRepo: productRepository,
  ) {}

  //=============================== Add ===============================
  async addToCart({ productId, quantity }: AddToCartDto, user: UserDocument) {
    const product = await this.findProductOrFail(String(productId));

    const finalPrice: number = product.get('finalPrice');

    const cart = await this.cartRepo.findOne({
      filter: { createdBy: user._id },
    });

    if (!cart) {
      this.checkStock(product, quantity);
      return await this.cartRepo.create({
        createdBy: user._id,
        products: [{ productId: product._id, quantity, finalPrice }],
      });
    }

    const item = this.findItem(cart, String(productId));

    this.checkStock(product, quantity + (item?.quantity ?? 0));

    if (item) {
      item.quantity += quantity;
      item.finalPrice = finalPrice;
    } else {
      cart.products.push({ productId: product._id, quantity, finalPrice });
    }

    // save() recalculates subTotal, findOneAndUpdate() does not
    return await cart.save();
  }

  //=============================== Get ===============================
  async getCart(user: UserDocument) {
    return await this.findCartOrFail(user);
  }

  //=============================== Update quantity ===============================
  async updateCart(
    productId: string,
    { quantity }: UpdateCartDto,
    user: UserDocument,
  ) {
    const product = await this.findProductOrFail(productId);
    const cart = await this.findCartOrFail(user);

    const item = this.findItem(cart, productId);
    if (!item) throw new NotFoundException('Product is not in the cart');

    this.checkStock(product, quantity);
    item.quantity = quantity;
    item.finalPrice = product.get('finalPrice');
    return await cart.save();
  }

  //=============================== Remove ===============================
  async removeFromCart(productId: string, user: UserDocument) {
    this.checkId(productId);
    const cart = await this.findCartOrFail(user);

    if (!this.findItem(cart, productId))
      throw new NotFoundException('Product is not in the cart');

    cart.products = cart.products.filter(
      (item) => !item.productId.equals(productId),
    );
    return await cart.save();
  }

  //=============================== Helpers ===============================
  private checkId(id: string) {
    if (!Types.ObjectId.isValid(id))
      throw new BadRequestException('Invalid product id');
  }

  private async findProductOrFail(id: string) {
    this.checkId(id);
    const product = await this.productRepo.findOne({
      filter: { _id: id, deletedAt: { $exists: false } },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  private async findCartOrFail(user: UserDocument) {
    const cart = await this.cartRepo.findOne({
      filter: { createdBy: user._id },
    });
    if (!cart) throw new NotFoundException('Cart not found');
    return cart;
  }

  private findItem(cart: CartDocument, productId: string) {
    return cart.products.find((item) => item.productId.equals(productId));
  }

  private checkStock(product: ProductDocument, quantity: number) {
    if (quantity > product.stock)
      throw new BadRequestException(`Only ${product.stock} items in stock`);
  }
}
