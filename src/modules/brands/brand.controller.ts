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
import { brandService } from './brand.service.js';
import { CreateBrandDto, UpdateBrandDto } from '../dto/brand.dto.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { Types } from 'mongoose';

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

  // createBrand(
  //   @Body() body: CreateBrandDto,
  //   @UploadedFile() file: Express.Multer.File,
  //   @User() user: UserDocument,
  // ) {
  //   return this.brandService.createBrand(body, file, user);
  // }

  // @Get()
  // getBrands(@Query('page') page?: string, @Query('limit') limit?: string) {
  //   return this.brandService.getBrands(
  //     page ? Number(page) : undefined,
  //     limit ? Number(limit) : undefined,
  //   );
  // }

  // @Get(':id')
  // getBrand(@Param('id') id: string) {
  //   return this.brandService.getBrand(id);
  // }

  // @Delete(':id')
  // @UseGuards(AuthenticationGuard)
  // deleteBrand(@Param('id') id: string, @User() user: UserDocument) {
  //   return this.brandService.deleteBrand(id, user);
  // }
}
