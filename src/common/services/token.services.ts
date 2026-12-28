import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService, JwtSignOptions, JwtVerifyOptions } from '@nestjs/jwt';
import { userRepository } from '../../DB/repositories/user.repository.js';
import type { UserDocument } from '../../DB/models/user_model.js';
import { RedisService } from './redis.service.js';

export const REFRESH_TOKEN_TTL = 7 * 24 * 60 * 60; // 7 days, in seconds

export interface TokenPayload {
  id: string;
  sid: string; // the login this token belongs to
  version: number; // user.tokenVersion when the token was created
  type?: 'refresh';
}

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService,private readonly userRepository:userRepository,private readonly redisService: RedisService) {}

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

    // A refresh token only works on /auth/refresh-token
    if (decode.type === 'refresh') {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.findTokenUser(decode);
    return { user, decode };
  };

  //============================== Access & Refresh ==============================
  async generateAccessToken(user: UserDocument, sid: string) {
    return await this.generateToken({
      payload: {
        id: user._id,
        email: user.email,
        sid,
        version: user.tokenVersion ?? 0,
      },
      options: { secret: process.env.SECRET_KEY, expiresIn: '1h' },
    });
  }

  async generateRefreshToken(user: UserDocument, sid: string) {
    return await this.generateToken({
      payload: {
        id: user._id,
        sid,
        version: user.tokenVersion ?? 0,
        type: 'refresh',
      },
      options: {
        secret: process.env.JWT_REFRESH_SECRET,
        expiresIn: REFRESH_TOKEN_TTL,
      },
    });
  }

  async verifyRefreshToken(token: string) {
    const decode: TokenPayload = await this.verifyToken({
      token,
      options: { secret: process.env.JWT_REFRESH_SECRET },
    });
    if (decode.type !== 'refresh') {
      throw new UnauthorizedException('Invalid or expired token');
    }
    return { user: await this.findTokenUser(decode), decode };
  }

  revokedKey(sid: string) {
    return `revoked_session::${sid}`;
  }

  // The token's signature is already checked. This rejects it if the user logged out
  // or changed the password after it was created.
  private async findTokenUser(decode: TokenPayload) {
    // If Redis is down this returns undefined and the token passes, so the site keeps working
    if (
      !decode.sid ||
      (await this.redisService.exists(this.revokedKey(decode.sid)))
    ) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.userRepository.findOne({
      filter: { _id: decode.id },
    });
    if (!user) {
      throw new HttpException('User Not Exist Or Not Confirmed', 400);
    }
    if ((user.tokenVersion ?? 0) !== decode.version) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    return user;
  }
}
