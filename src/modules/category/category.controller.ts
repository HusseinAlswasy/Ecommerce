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
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { UserDocument } from '../../DB/models/user_model.js';
import { User } from '../../common/decorator/user.decorator.js';
import multerCloud from '../../common/utils/multer.js';
import { CategoryService } from './category.service.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { PaginationDto } from '../dto/pagination.dto.js';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto.js';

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

  @Get()
  getCategories(
    // transform: true turns "2" from the URL into the number 2
    @Query(new ValidationPipe({ transform: true })) query: PaginationDto,
  ) {
    return this.CategoryService.getCategories(query);
  }

  @Get(':id')
  getCategory(@Param('id') id: string) {
    return this.CategoryService.getCategory(id);
  }

  @Patch(':id')
  @Auth({ roles: [RoleEnum.ADMIN] })
  @UseInterceptors(FileInterceptor('logo', multerCloud({})))
  updateCategory(
    @Param('id') id: string,
    @Body() body: UpdateCategoryDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @User() user: UserDocument,
  ) {
    return this.CategoryService.updateCategory(id, body, file, user);
  }

  @Delete(':id')
  @Auth({ roles: [RoleEnum.ADMIN] })
  deleteCategory(@Param('id') id: string, @User() user: UserDocument) {
    return this.CategoryService.deleteCategory(id, user);
  }
}
