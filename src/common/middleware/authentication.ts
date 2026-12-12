import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { TokenService } from '../services/token.services.js';

@Injectable()
export class Authentication implements NestMiddleware {
  constructor(private readonly tokenService: TokenService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const { authorization } = req.headers;
    if (!authorization) {
      throw new UnauthorizedException('token not exist');
    }
    // await this.tokenService.decode_and_fetchUser(authorization,{secret:"mysecret"});
    next();
  }
}
