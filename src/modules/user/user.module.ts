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

@Module({
  imports: [UserModel, redisModule],
  controllers: [userController],
  providers: [
    userService,
    userRepository,
    SecurityService,
    RedisService,
    TokenService,
    JwtService,
  ],
})
export class userModule {}
//  implements NestModule {
//   configure(consumer: MiddlewareConsumer) {
//     consumer.apply(Authentication).forRoutes('*');
//   }
// }
