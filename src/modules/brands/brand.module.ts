import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { brandController } from './brand.controller.js';
import { brandService } from './brand.service.js';
import { BrandModel } from '../../DB/models/brand_model.js';
import { UserModel } from '../../DB/models/user_model.js';
import { brandRepository } from '../../DB/repositories/brand.repository.js';
import { userRepository } from '../../DB/repositories/user.repository.js';
import { TokenService } from '../../common/services/token.services.js';
import { s3Service } from '../../common/services/s3.service.js';

@Module({
  // UserModel + userRepository + TokenService + JwtService are needed by AuthenticationGuard
  imports: [BrandModel, UserModel],
  controllers: [brandController],
  providers: [
    brandService,
    brandRepository,
    userRepository,
    TokenService,
    JwtService,
    s3Service,
  ],
})
export class brandModule {}
