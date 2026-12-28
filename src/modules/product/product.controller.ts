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
import { ProductService } from './product.service.js';
import {
  CreateProductDto,
  GetProductsDto,
  UpdateProductDto,
} from '../dto/product.dto.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { RoleEnum } from '../../common/enum/user.enum.js';

@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @Auth({ roles: [RoleEnum.ADMIN] })
  @UseInterceptors(FileInterceptor('logo', multerCloud({})))
  createProduct(
    @Body() body: CreateProductDto,
    @UploadedFile() file: Express.Multer.File,
    @User() user: UserDocument,
  ) {
    return this.productService.createProduct(body, file, user);
  }

  @Get()
  getProducts(
    // transform: true turns "2" from the URL into the number 2
    @Query(new ValidationPipe({ transform: true })) query: GetProductsDto,
  ) {
    return this.productService.getProducts(query);
  }

  @Get(':id')
  getProduct(@Param('id') id: string) {
    return this.productService.getProduct(id);
  }

  @Patch(':id')
  @Auth({ roles: [RoleEnum.ADMIN] })
  @UseInterceptors(FileInterceptor('logo', multerCloud({})))
  updateProduct(
    @Param('id') id: string,
    @Body() body: UpdateProductDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @User() user: UserDocument,
  ) {
    return this.productService.updateProduct(id, body, file, user);
  }

  @Delete(':id')
  @Auth({ roles: [RoleEnum.ADMIN] })
  deleteProduct(@Param('id') id: string, @User() user: UserDocument) {
    return this.productService.deleteProduct(id, user);
  }
}
