import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { UserDocument } from '../../DB/models/user_model.js';
import { userRepository } from '../../DB/repositories/user.repository.js';
import {
  ChangePasswordDto,
  ConfirmEmailDto,
  ResetPasswordDto,
  SignInDto,
  SignUpDto,
  UpdateProfileDto,
} from '../dto/user.dto.js';
import { SecurityService } from '../../security/security.services.js';
import { RedisService } from '../../common/services/redis.service.js';
import {
  REFRESH_TOKEN_TTL,
  TokenService,
  type TokenPayload,
} from '../../common/services/token.services.js';
import { s3Service } from '../../common/services/s3.service.js';
import { OtpService } from '../../common/services/otp.service.js';
import { OtpEnum } from '../../common/enum/user.enum.js';

const MAX_PASSWORD_TRIES = 5;
const PASSWORD_BLOCK_TTL = 15 * 60;

@Injectable()
export class userService {
  private readonly logger = new Logger(userService.name);

  constructor(
    private readonly userRepo: userRepository,
    private readonly securityService: SecurityService,
    private readonly redisService: RedisService,
    private readonly tokenService: TokenService,
    private readonly S3Service: s3Service,
    private readonly otpService: OtpService,
  ) {}

  //=============================== Sign Up ===============================
  async signUp(body: SignUpDto) {
    const { fName, lName, email, age, phone, password } = body;

    const userExists = await this.userRepo.findOne({ filter: { email } });
    if (userExists) throw new ConflictException('User already exists');
    const hashedPassword = await this.securityService.hashPassword(password);

    const user = await this.userRepo.create({
      fName,
      lName,
      email,
      age,
      phone,
      password: hashedPassword,
    });

    // The account is saved, so a mail problem must not fail the request.
    // The user can ask for another code from /auth/resend-otp
    this.sendInBackground(async () => {
      await this.otpService.checkSendLimit(OtpEnum.CONFIRM_EMAIL, user.email);
      await this.otpService.send(OtpEnum.CONFIRM_EMAIL, user.email);
    });
    return user;
  }

  //=============================== Confirm Email ===============================
  async confirmEmail({ email, otp }: ConfirmEmailDto) {
    email = email.toLowerCase();
    await this.otpService.verify(OtpEnum.CONFIRM_EMAIL, email, otp);

    await this.userRepo.findOneAndUpdate({
      filter: { email },
      update: { confirmed: true },
    });
    return { message: 'Email confirmed successfully' };
  }

  async resendOtp(email: string) {
    email = email.toLowerCase();
    await this.otpService.checkSendLimit(OtpEnum.CONFIRM_EMAIL, email);

    this.sendInBackground(async () => {
      const user = await this.userRepo.findOne({ filter: { email } });
      if (user && !user.confirmed) {
        await this.otpService.send(OtpEnum.CONFIRM_EMAIL, email);
      }
    });
    // Same answer for every email, so nobody can tell which ones are registered
    return { message: 'If this email needs confirmation, a code was sent' };
  }

  //=============================== Sign In ===============================
  async signIn(body: SignInDto, ip: string) {
    const email = body.email.toLowerCase();
    const triesKey = this.signInTriesKey(email, ip);
    await this.limitPasswordTries(triesKey);

    const user = await this.userRepo.findOne({ filter: { email } });
    // Same message for a wrong email or password, so nobody can tell which emails are registered
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const isPasswordValid = await this.securityService.comparePassword(
      body.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    await this.redisService.deleteKey(triesKey);

    if (!user.confirmed) {
      throw new ForbiddenException('Please confirm your email first');
    }
    return await this.createTokens(user);
  }

  //=============================== Refresh Token ===============================
  async refreshToken(refreshToken: string) {
    const { user, decode } =
      await this.tokenService.verifyRefreshToken(refreshToken);
    return {
      access_Token: await this.tokenService.generateAccessToken(
        user,
        decode.sid,
      ),
    };
  }

  //=============================== Logout ===============================
  async logout(decode: TokenPayload) {
    // The access and refresh tokens of one login share the same sid, so both stop working
    const saved = await this.redisService.setValue({
      key: this.tokenService.revokedKey(decode.sid),
      value: '1',
      ttl: REFRESH_TOKEN_TTL,
    });
    if (!saved) {
      throw new ServiceUnavailableException('Logout failed, try again later');
    }
    return { message: 'Logged out successfully' };
  }

  //=============================== Forgot Password ===============================
  async forgotPassword(email: string) {
    email = email.toLowerCase();
    await this.otpService.checkSendLimit(OtpEnum.RESET_PASSWORD, email);

    this.sendInBackground(async () => {
      const user = await this.userRepo.findOne({ filter: { email } });
      if (user) await this.otpService.send(OtpEnum.RESET_PASSWORD, email);
    });
    return { message: 'If this email is registered, a code was sent' };
  }

  async resetPassword(body: ResetPasswordDto, ip: string) {
    const email = body.email.toLowerCase();
    await this.otpService.verify(OtpEnum.RESET_PASSWORD, email, body.otp);

    const user = await this.userRepo.findOne({ filter: { email } });
    if (!user) throw new BadRequestException('Invalid or expired code');

    await this.setPassword(user, body.password);
    // The code reached this inbox, so the email is confirmed too
    user.confirmed = true;
    await user.save();
    await this.redisService.deleteKey(this.signInTriesKey(email, ip));
    return { message: 'Password changed, please sign in' };
  }

  //=============================== Change Password ===============================
  async changePassword(user: UserDocument, body: ChangePasswordDto) {
    const triesKey = `password_tries::${user._id}`;
    await this.limitPasswordTries(triesKey);

    const isPasswordValid = await this.securityService.comparePassword(
      body.oldPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw new BadRequestException('Old password is wrong');
    }
    await this.redisService.deleteKey(triesKey);
    if (body.oldPassword === body.password) {
      throw new BadRequestException('New password must be different');
    }

    await this.setPassword(user, body.password);
    await user.save();
    // Every old token stopped working, so give this device new ones
    return {
      message: 'Password changed successfully',
      ...(await this.createTokens(user)),
    };
  }

  //=============================== Update Profile ===============================
  async updateProfile(
    user: UserDocument,
    body: UpdateProfileDto,
    file: Express.Multer.File | undefined,
  ) {
    const { fName, lName, age, phone } = body ?? {};
    if (!fName && !lName && age == null && !phone && !file) {
      throw new BadRequestException(
        'Send at least one: fName, lName, age, phone or avatar',
      );
    }

    if (fName) user.fName = fName;
    if (lName) user.lName = lName;
    if (age != null) user.age = age;
    if (phone) user.phone = phone;

    const oldAvatar = user.avatar;
    if (file) {
      user.avatar = await this.S3Service.uploadFile({ path: 'users', file });
    }

    try {
      await user.save();
    } catch (error) {
      // Saving failed, so don't leave the new avatar unused in S3
      if (file) await this.S3Service.deleteFile(user.avatar!);
      throw error;
    }

    if (file && oldAvatar) await this.S3Service.deleteFile(oldAvatar);
    return user;
  }

  //=============================== Helpers ===============================
  private async createTokens(user: UserDocument) {
    const sid = randomUUID(); // one id per login, used by logout
    return {
      access_Token: await this.tokenService.generateAccessToken(user, sid),
      refresh_Token: await this.tokenService.generateRefreshToken(user, sid),
    };
  }

  private async setPassword(user: UserDocument, password: string) {
    user.password = await this.securityService.hashPassword(password);
    // Tokens carry this number, so changing it cancels all of them
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  }

  // Per email + ip, so an attacker can't lock the real owner out from another network
  private signInTriesKey(email: string, ip: string) {
    return `signin_tries::${email}::${ip}`;
  }

  private async limitPasswordTries(key: string) {
    await this.redisService.limit({
      key,
      max: MAX_PASSWORD_TRIES,
      ttl: PASSWORD_BLOCK_TTL,
      message: 'Too many attempts, try again in 15 minutes',
    });
  }

  // Not awaited: the answer must not show, by its content or its speed, if the email exists
  private sendInBackground(task: () => Promise<void>) {
    task().catch((error) =>
      this.logger.error(`Sending the code failed: ${error?.message}`),
    );
  }
}
