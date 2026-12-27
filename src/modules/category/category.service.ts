import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import slugify from 'slugify';
import { UserDocument } from '../../DB/models/user_model.js';
import { s3Service } from '../../common/services/s3.service.js';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto.js';
import { PaginationDto } from '../dto/pagination.dto.js';
import { categoryRepository } from '../../DB/repositories/category.repository.js';
import { brandRepository } from '../../DB/repositories/brand.repository.js';

@Injectable()
export class CategoryService {
  constructor(
    private readonly CategoryRepo: categoryRepository,
    private readonly S3Service: s3Service,
    private readonly brandRepo: brandRepository,
  ) {}

  //=============================== Create ===============================
  async createCategory(
    body: CreateCategoryDto,
    file: Express.Multer.File,
    user: UserDocument,
  ) {
    if (!file) throw new BadRequestException('Category logo is required');

    const { name, brand } = body;
    await this.checkBrands(brand);

    const CategoryExists = await this.CategoryRepo.findOne({
      filter: { name, deletedAt: { $exists: false } },
    });
    if (CategoryExists) throw new ConflictException('Category already exists');

    const logo = await this.S3Service.uploadFile({ path: 'categories', file });

    try {
      return await this.CategoryRepo.create({
        name,
        logo,
        createdBy: user._id,
        brands: brand,
      });
    } catch (error) {
      await this.S3Service.deleteFile(logo);
      throw error;
    }
  }

  //=============================== Update ===============================
  async updateCategory(
    id: string,
    body: UpdateCategoryDto,
    file: Express.Multer.File | undefined,
    user: UserDocument,
  ) {
    const category = await this.findCategoryOrFail(id);
    const { name, brand } = body ?? {};
    if (!name && !brand && !file) {
      throw new BadRequestException('Send at least one: name, brand or logo');
    }

    // The new list replaces the old one
    if (brand) {
      await this.checkBrands(brand);
      category.brands = brand;
    }

    if (name && name !== category.name) {
      const nameTaken = await this.CategoryRepo.findOne({
        filter: { name, deletedAt: { $exists: false } },
      });
      if (nameTaken) throw new ConflictException('Category name already exists');
      category.name = name;
      // the slug default only runs on create, so update it by hand
      category.slug = slugify(name, {
        replacement: '-',
        trim: true,
        lower: true,
      });
    }

    const oldLogo = category.logo;
    if (file) {
      category.logo = await this.S3Service.uploadFile({
        path: 'categories',
        file,
      });
    }

    category.updatedBy = user._id;
    try {
      await category.save();
    } catch (error) {
      // Saving failed, so don't leave the new logo unused in S3
      if (file) await this.S3Service.deleteFile(category.logo);
      throw error;
    }

    if (file) await this.S3Service.deleteFile(oldLogo);
    return category;
  }

  //=============================== Get All ===============================
  async getCategories({ page, limit }: PaginationDto) {
    return await this.CategoryRepo.paginate({
      page,
      limit,
      search: { deletedAt: { $exists: false } },
      sort: { createdAt: -1 },
    });
  }

  //=============================== Get One ===============================
  async getCategory(id: string) {
    return await this.findCategoryOrFail(id);
  }

  //=============================== Delete (soft) ===============================
  async deleteCategory(id: string, user: UserDocument) {
    const category = await this.findCategoryOrFail(id);
    category.deletedAt = new Date();
    category.deletedBy = user._id;
    await category.save();
    return { message: 'Category deleted successfully' };
  }

  //=============================== Helpers ===============================
  // Every brand in the list must exist and not be deleted
  private async checkBrands(brand: Types.ObjectId[]) {
    const found = await this.brandRepo.find({
      filter: { _id: { $in: brand }, deletedAt: { $exists: false } },
    });
    if (found.length !== brand.length) {
      throw new NotFoundException('Some brands not found');
    }
  }

  private async findCategoryOrFail(id: string) {
    if (!Types.ObjectId.isValid(id))
      throw new BadRequestException('Invalid category id');

    const category = await this.CategoryRepo.findOne({
      filter: { _id: id, deletedAt: { $exists: false } },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }
}
