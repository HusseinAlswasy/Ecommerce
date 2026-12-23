import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserDocument } from '../../DB/models/user_model.js';
import { s3Service } from '../../common/services/s3.service.js';
import { CreateCategoryDto } from '../dto/category.dto.js';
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
    const found = await this.brandRepo.find({
      filter: { _id: { $in: brand }, deletedAt: { $exists: false } },
    });
    if (found.length !== brand.length) {
      throw new NotFoundException('Some brands not found');
    }
    const CategoryExists = await this.CategoryRepo.findOne({
      filter: { name },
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
}
