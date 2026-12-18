
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { TokenService } from '../services/token.services.js';

// Checks the token and puts the logged-in user on req.user.
// Role checks live in AuthorizationGuard.
@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(private readonly tokenService:TokenService) {}
  async canActivate(
    context: ExecutionContext,
  ):  Promise<boolean> {
    let req:any
    let authorization: string = '';
    if(context.getType() === 'http'){
      req = context.switchToHttp().getRequest();
      authorization = req.headers.authorization;
    }else if(context.getType() === 'rpc'){
      req = context.switchToRpc().getContext();
    }else if(context.getType() === 'ws'){
      req = context.switchToWs().getClient();
    }
    const {user,decode}= await this.tokenService.decode_and_fetchUser(authorization,{secret:process.env.SECRET_KEY});
    req.user = user;
    req.decode = decode;
    return true;
  }
}
