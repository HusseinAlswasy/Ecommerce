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
import { brandService } from './brand.service.js';
import { CreateBrandDto, UpdateBrandDto } from '../dto/brand.dto.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { PaginationDto } from '../dto/pagination.dto.js';

@Controller('brands')
export class brandController {
  constructor(private readonly brandService: brandService) {}

  @Post()
  @Auth({ roles: [RoleEnum.ADMIN] })
  @UseInterceptors(FileInterceptor('logo', multerCloud({})))
  createBrand(
    @Body() body: CreateBrandDto,
    @UploadedFile() file: Express.Multer.File,
    @User() user: UserDocument,
  ) {
    return this.brandService.createBrand(body, file, user);
  }

  @Get()
  getBrands(
    // transform: true turns "2" from the URL into the number 2
    @Query(new ValidationPipe({ transform: true })) query: PaginationDto,
  ) {
    return this.brandService.getBrands(query);
  }

  @Get(':id')
  getBrand(@Param('id') id: string) {
    return this.brandService.getBrand(id);
  }

  @Patch(':id')
  @Auth({ roles: [RoleEnum.ADMIN] })
  @UseInterceptors(FileInterceptor('logo', multerCloud({})))
  updateBrand(
    @Param('id') id: string,
    @Body() body: UpdateBrandDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @User() user: UserDocument,
  ) {
    return this.brandService.updateBrand(id, body, file, user);
  }

  @Delete(':id')
  @Auth({ roles: [RoleEnum.ADMIN] })
  deleteBrand(@Param('id') id: string, @User() user: UserDocument) {
    return this.brandService.deleteBrand(id, user);
  }
}
