import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import slugify from 'slugify';
import { brandRepository } from '../../DB/repositories/brand.repository.js';
import { UserDocument } from '../../DB/models/user_model.js';
import { s3Service } from '../../common/services/s3.service.js';
import { CreateBrandDto, UpdateBrandDto } from '../dto/brand.dto.js';
import { PaginationDto } from '../dto/pagination.dto.js';

@Injectable()
export class brandService {
  constructor(
    private readonly brandRepo: brandRepository,
    private readonly S3Service: s3Service,
  ) {}



  //=============================== Create ===============================
  async createBrand(body: CreateBrandDto, file: Express.Multer.File, user: UserDocument) {
    if (!file) throw new BadRequestException('Brand logo is required');

    const { name, slogan } = body;
    const brandExists = await this.brandRepo.findOne({
      filter: { name, deletedAt: { $exists: false } },
    });
    if (brandExists) throw new ConflictException('Brand already exists');

    const logo = await this.S3Service.uploadFile({ path: 'brands', file });

    try {
      return await this.brandRepo.create({ name, slogan, logo, createdBy: user._id });
    } catch (error) {
      // Saving failed, so don't leave an unused logo in S3
      await this.S3Service.deleteFile(logo);
      throw error;
    }
  }

    //=============================== Update ===============================
  async updateBrand(
    id: string,
    body: UpdateBrandDto,
    file: Express.Multer.File | undefined,
    user: UserDocument,
  ) {
    const brand = await this.findBrandOrFail(id);
const { name, slogan } = body ?? {};
    if (!name && !slogan && !file) {
      throw new BadRequestException('Send at least one: name, slogan or logo');
    }

    if (name && name !== brand.name) {
      const nameTaken = await this.brandRepo.findOne({
        filter: { name, deletedAt: { $exists: false } },
      });
      if (nameTaken) throw new ConflictException('Brand name already exists');
      brand.name = name;
      // the slug default only runs on create, so update it by hand
      brand.slug = slugify(name, { replacement: '-', trim: true, lower: true });
    }
    if (slogan) brand.slogan = slogan;

    const oldLogo = brand.logo;
    if (file) {
      brand.logo = await this.S3Service.uploadFile({ path: 'brands', file });
    }

    brand.updatedBy = user._id;
    try {
      await brand.save();
    } catch (error) {
      // Saving failed, so don't leave the new logo unused in S3
      if (file) await this.S3Service.deleteFile(brand.logo);
      throw error;
    }

    if (file) await this.S3Service.deleteFile(oldLogo);
    return brand;
  }

  //=============================== Get All ===============================
  async getBrands({ page, limit }: PaginationDto) {
    return await this.brandRepo.paginate({
      page,
      limit,
      search: { deletedAt: { $exists: false } },
      sort: { createdAt: -1 },
    });
  }

  //=============================== Get One ===============================
  async getBrand(id: string) {
    return await this.findBrandOrFail(id);
  }

  //=============================== Delete (soft) ===============================
  async deleteBrand(id: string, user: UserDocument) {
    const brand = await this.findBrandOrFail(id);
    brand.deletedAt = new Date();
    brand.deletedBy = user._id;
    await brand.save();
    return { message: 'Brand deleted successfully' };
  }

  //=============================== Helpers ===============================
  private async findBrandOrFail(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid brand id');

    const brand = await this.brandRepo.findOne({
      filter: { _id: id, deletedAt: { $exists: false } },
    });
    if (!brand) throw new NotFoundException('Brand not found');
    return brand;
  }
}
