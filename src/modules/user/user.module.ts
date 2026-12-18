import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { userService } from './user.service.js';
import { userController } from './user.controller.js';
import { UserModel } from '../../DB/models/user_model.js';
import { userRepository } from '../../DB/repositories/user.repository.js';
import { SecurityService } from '../../security/security.services.js';
import { RedisService } from '../../common/services/redis.service.js';
import { redisModule } from '../../common/utils/redis.module.js';
import { Authentication } from '../../common/middleware/authentication.js';
import { TokenService } from '../../common/services/token.services.js';
import { JwtService } from '@nestjs/jwt';
import { MulterModule } from '@nestjs/platform-express';
import multer from 'multer';
import { s3Service } from '../../common/services/s3.service.js';
@Module({
  imports: [
    UserModel,
     redisModule,
    //  MulterModule.register({
    //   storage: multer.memoryStorage(),
    // })
    // MulterModule.register({
    //   storage: multer.diskStorage({
    //     destination: "uploads",
    //     filename: (req, file, cb) => {
    //       const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    //       cb(null, file.fieldname + '-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
    //     }
    //   })
    // })
    ],
  controllers: [userController],
  providers: [
    userService,
    userRepository,
    SecurityService,
    RedisService,
    TokenService,
    JwtService,
    s3Service
  ],
})
export class userModule {}
//  implements NestModule {
//   configure(consumer: MiddlewareConsumer) {
//     consumer.apply(Authentication).forRoutes('*');
//   }
// }
