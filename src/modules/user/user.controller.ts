import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  SetMetadata,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import type { UserDocument } from '../../DB/models/user_model.js';
import { userService } from './user.service.js';
import { SignInDto, SignUpDto } from '../dto/user.dto.js';
import { AuthenticationGuard } from '../../common/guards/authentication.guards.js';
import { User } from '../../common/decorator/user.decorator.js';
import { LoggingInterceptor } from '../../common/interceptor/logging.interceptor.js';

type AuthenticatedRequest = Request & { user: UserDocument };

@Controller('auth')
export class userController {
  constructor(private readonly userService: userService) {}

  @Get('user')
  @UseGuards(AuthenticationGuard)
  // @UseInterceptors(LoggingInterceptor)
  getUser(@User() user: UserDocument) {
    return {user};
    // return this.userService.getUser(req.user._id.toString());
  }
  @Post('signup')
  signUp(@Body() body: SignUpDto) {
    return this.userService.signUp(body);
  }
  @Post('signIn')
  signIn(@Body() body: SignInDto) {
    return this.userService.signIn(body);
  }
}
