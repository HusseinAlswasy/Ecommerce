import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import slugify from 'slugify';
import { productRepository } from '../../DB/repositories/product.repository.js';
import { UserDocument } from '../../DB/models/user_model.js';
import { s3Service } from '../../common/services/s3.service.js';
import {
  CreateProductDto,
  GetProductsDto,
  UpdateProductDto,
} from '../dto/product.dto.js';
import { categoryRepository } from '../../DB/repositories/category.repository.js';
import { brandRepository } from '../../DB/repositories/brand.repository.js';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepo: productRepository,
    private readonly S3Service: s3Service,
    private readonly categoryRepo: categoryRepository,
    private readonly brandRepo: brandRepository,
  ) {}

  //=============================== Create ===============================
  async createProduct(
    body: CreateProductDto,
    file: Express.Multer.File,
    user: UserDocument,
  ) {
    const { name, brandId } = body;
    const brand = await this.brandRepo.findOne({
      filter: { _id: body.brandId, deletedAt: { $exists: false } },
    });

    if (!brand) throw new NotFoundException('Brand not found');

    const category = await this.categoryRepo.findOne({
      filter: { _id: body.categoryId, deletedAt: { $exists: false } },
    });

    if (!category) throw new NotFoundException('Category not found');

    if (!file) throw new BadRequestException('Product logo is required');

    const productExist = await this.productRepo.findOne({
      filter: { name, deletedAt: { $exists: false } },
    });
    if (productExist) throw new ConflictException('Product already exists');

    const logo = await this.S3Service.uploadFile({ path: 'products', file });

    try {
      return await this.productRepo.create({
        name,
        description: body.description,
        price: body.price,
        stock: body.stock,
        discount: body.discount,
        brandId,
        categoryId: body.categoryId,
        logo,
        createdBy: user._id,
      });
    } catch (error) {
      await this.S3Service.deleteFile(logo);
      throw error;
    }
  }

  //=============================== Update ===============================
  async updateProduct(
    id: string,
    body: UpdateProductDto,
    file: Express.Multer.File | undefined,
    user: UserDocument,
  ) {
    const product = await this.findProductOrFail(id);
    const { name, description, price, stock, discount, brandId, categoryId } =
      body ?? {};

    // price, stock and discount can be 0, so compare with null instead of using !price
    const hasPrice = price != null;
    const hasStock = stock != null;
    const hasDiscount = discount != null;

    if (
      !name &&
      !description &&
      !hasPrice &&
      !hasStock &&
      !hasDiscount &&
      !brandId &&
      !categoryId &&
      !file
    ) {
      throw new BadRequestException(
        'Send at least one: name, description, price, stock, discount, brandId, categoryId or logo',
      );
    }

    if (brandId) {
      const brand = await this.brandRepo.findOne({
        filter: { _id: brandId, deletedAt: { $exists: false } },
      });
      if (!brand) throw new NotFoundException('Brand not found');
      product.brandId = brandId;
    }

    if (categoryId) {
      const category = await this.categoryRepo.findOne({
        filter: { _id: categoryId, deletedAt: { $exists: false } },
      });
      if (!category) throw new NotFoundException('Category not found');
      product.categoryId = categoryId;
    }

    if (name && name !== product.name) {
      const nameTaken = await this.productRepo.findOne({
        filter: { name, deletedAt: { $exists: false } },
      });
      if (nameTaken) throw new ConflictException('Product name already exists');
      product.name = name;
      // the slug default only runs on create, so update it by hand
      product.slug = slugify(name, {
        replacement: '-',
        trim: true,
        lower: true,
      });
    }
    if (description) product.description = description;
    if (hasPrice) product.price = price;
    if (hasStock) product.stock = stock;
    if (hasDiscount) product.discount = discount;
    product.updatedBy = user._id;

    const oldLogo = product.logo;
    if (file) {
      product.logo = await this.S3Service.uploadFile({
        path: 'products',
        file,
      });
    }

    try {
      await product.save();
    } catch (error) {
      // Saving failed, so don't leave the new logo unused in S3
      if (file) await this.S3Service.deleteFile(product.logo);
      throw error;
    }

    if (file) await this.S3Service.deleteFile(oldLogo);
    return product;
  }

  //=============================== Get All ===============================
  async getProducts({ page, limit }: GetProductsDto) {
    return await this.productRepo.paginate({
      page,
      limit,
      search: { deletedAt: { $exists: false } },
      sort: { createdAt: -1 },
    });
  }

  //=============================== Get One ===============================
  async getProduct(id: string) {
    return await this.findProductOrFail(id);
  }

  //=============================== Delete (soft) ===============================
  async deleteProduct(id: string, user: UserDocument) {
    const product = await this.findProductOrFail(id);
    product.deletedAt = new Date();
    product.deletedBy = user._id;
    await product.save();
    return { message: 'Product deleted successfully' };
  }

  //=============================== Helpers ===============================
  private async findProductOrFail(id: string) {
    if (!Types.ObjectId.isValid(id))
      throw new BadRequestException('Invalid product id');

    const product = await this.productRepo.findOne({
      filter: { _id: id, deletedAt: { $exists: false } },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }
}
