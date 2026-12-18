import { ForbiddenException, HttpException, Injectable } from '@nestjs/common';
import { IUser } from '../../DB/models/user_model.js';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { userRepository } from '../../DB/repositories/user.repository.js';
import { SignInDto, SignUpDto } from '../dto/user.dto.js';
import { SecurityService } from '../../security/security.services.js';
import { RedisService } from '../../common/services/redis.service.js';
import { TokenService } from '../../common/services/token.services.js';
import { s3Service } from '../../common/services/s3.service.js';

@Injectable()
export class userService {
  constructor(
    private readonly userRepo: userRepository,
    private readonly securityService: SecurityService,
    private readonly redisService: RedisService,
    private readonly tokenService: TokenService,
    private readonly S3Service: s3Service
  ) {}
  async signUp(body: SignUpDto) {
    const { fName, lName, email, age, phone, password } = body;

    const userExists = await this.userRepo.findOne({ filter: { email } });
    if (userExists) throw new ForbiddenException('User already exists');
    const hashedPassword = await this.securityService.hashPassword(password);

    const user = await this.userRepo.create({
      fName,
      lName,
      email,
      age,
      phone,
      password: hashedPassword,
    });
    return user;
  }

  async signIn(body: SignInDto) {
    const { email, password } = body;

    const userExists = await this.userRepo.findOne({ filter: { email } });
    if (!userExists) throw new ForbiddenException('User Not exists');
    const isPasswordValid = await this.securityService.comparePassword(
      password,
      userExists.password,
    );

    if (!isPasswordValid) {
      throw new ForbiddenException('Invalid credentials');
    }
    const access_Token = await this.tokenService.generateToken({
      payload: { id: userExists._id, email: userExists.email },
      options: { secret: process.env.SECRET_KEY, expiresIn: '1h' },
    });
    return {access_Token};
  }

  async getUser(id: string) {
    return await this.userRepo.findOne({
      filter: { _id: id },
      projection: { password: 0 },
    });
  }
}
