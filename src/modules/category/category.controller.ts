import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { UserDocument } from '../../DB/models/user_model.js';
import { AuthenticationGuard } from '../../common/guards/authentication.guards.js';
import { User } from '../../common/decorator/user.decorator.js';
import multerCloud from '../../common/utils/multer.js';
import { CategoryService } from './category.service.js';
import { CreateBrandDto, UpdateBrandDto } from '../dto/brand.dto.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { Types } from 'mongoose';
import { CreateCategoryDto } from '../dto/category.dto.js';

@Controller('categories')
export class CategoryController {
  constructor(private readonly CategoryService: CategoryService) {}

  @Post()
  @Auth({ roles: [RoleEnum.ADMIN] })
  @UseInterceptors(FileInterceptor('logo', multerCloud({})))
  createCategory(
    @Body() body: CreateCategoryDto,
    @UploadedFile() file: Express.Multer.File,
    @User() user: UserDocument,
  ) {
    return this.CategoryService.createCategory(body, file, user);
  }
}
