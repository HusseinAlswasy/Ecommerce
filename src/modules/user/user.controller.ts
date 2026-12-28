import {
  Body,
  Controller,
  Get,
  HttpCode,
  Ip,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import type { UserDocument } from '../../DB/models/user_model.js';
import { userService } from './user.service.js';
import {
  ChangePasswordDto,
  ConfirmEmailDto,
  EmailDto,
  RefreshTokenDto,
  ResetPasswordDto,
  SignInDto,
  SignUpDto,
  UpdateProfileDto,
} from '../dto/user.dto.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { User } from '../../common/decorator/user.decorator.js';
import multerCloud from '../../common/utils/multer.js';
import type { TokenPayload } from '../../common/services/token.services.js';

type AuthenticatedRequest = Request & {
  user: UserDocument;
  decode: TokenPayload;
};

@Controller('auth')
export class userController {
  constructor(private readonly userService: userService) {}

  @Get('user')
  @Auth()
  getUser(@User() user: UserDocument) {
    return { user };
  }

  @Post('signup')
  signUp(@Body() body: SignUpDto) {
    return this.userService.signUp(body);
  }

  @Post('confirm-email')
  @HttpCode(200)
  confirmEmail(@Body() body: ConfirmEmailDto) {
    return this.userService.confirmEmail(body);
  }

  @Post('resend-otp')
  @HttpCode(200)
  resendOtp(@Body() body: EmailDto) {
    return this.userService.resendOtp(body.email);
  }

  @Post('signIn')
  signIn(@Body() body: SignInDto, @Ip() ip: string) {
    return this.userService.signIn(body, ip);
  }

  @Post('refresh-token')
  @HttpCode(200)
  refreshToken(@Body() body: RefreshTokenDto) {
    return this.userService.refreshToken(body.refresh_Token);
  }

  @Post('logout')
  @HttpCode(200)
  @Auth()
  logout(@Req() req: AuthenticatedRequest) {
    return this.userService.logout(req.decode);
  }

  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword(@Body() body: EmailDto) {
    return this.userService.forgotPassword(body.email);
  }

  @Post('reset-password')
  @HttpCode(200)
  resetPassword(@Body() body: ResetPasswordDto, @Ip() ip: string) {
    return this.userService.resetPassword(body, ip);
  }

  @Patch('password')
  @Auth()
  changePassword(@User() user: UserDocument, @Body() body: ChangePasswordDto) {
    return this.userService.changePassword(user, body);
  }

  @Patch('user')
  @Auth()
  @UseInterceptors(
    FileInterceptor('avatar', {
      ...multerCloud({}),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    }),
  )
  updateProfile(
    @User() user: UserDocument,
    @Body() body: UpdateProfileDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.userService.updateProfile(user, body, file);
  }
}
