import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService, JwtSignOptions, JwtVerifyOptions } from '@nestjs/jwt';
import { userRepository } from '../../DB/repositories/user.repository.js';

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService,private readonly userRepository:userRepository) {}

  async generateToken({
    payload,
    options,
  }: {
    payload: object;
    options: JwtSignOptions;
  }) {
    const Token =  await this.jwtService.signAsync(payload, options);
    return {Token};
  }
  async verifyToken({
    token,
    options,
  }: {
    token: string;
    options: JwtVerifyOptions;
  }):Promise<any> {
    try {
      return await this.jwtService.verifyAsync(token, options);
    } catch (error) {
      // wrong signature, malformed or expired token -> 401 instead of 500
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  decode_and_fetchUser = async (authorization: string,options:any) => {
    if (!authorization?.startsWith('Bearer ')) {
      throw new HttpException('Please provide a valid token', 400);
    }
    const token = authorization.split(' ')[1];
    if (!token) {
      throw new HttpException('Please provide a valid token', 400);
    }

    const decode = await this.verifyToken({ token, options });

    if (!decode ) {
      throw new HttpException('invalid payload token', 400);
    }

    const user = await this.userRepository.findOne({
      filter: {
        _id: decode.id,
      },
    });

    if (!user) {
      throw new HttpException('User Not Exist Or Not Confirmed', 400);
    }

    return {user,decode};
  };
}
