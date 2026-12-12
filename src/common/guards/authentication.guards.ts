
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Observable } from 'rxjs';
import { TokenService } from '../services/token.services.js';
import { Reflector } from '@nestjs/core';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(private readonly tokenService:TokenService,private reflector:Reflector) {}
  async canActivate(
    context: ExecutionContext,
  ):  Promise<boolean> {

    const data = this.reflector.get("roles",context.getHandler());
    // console.log({data});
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
    console.log({user,decode});
    return true;
  }
}
