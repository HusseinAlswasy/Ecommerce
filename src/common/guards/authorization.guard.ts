import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '../enum/user.enum.js';
import { ROLES_KEY } from '../decorator/roles.decorator.js';

// Runs AFTER AuthenticationGuard: that guard puts the logged-in user on req.user,
// this guard checks whether that user's role is allowed on the route.
@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Roles from @Roles(...) on the method, or on the whole controller
    const roles = this.reflector.getAllAndOverride<RoleEnum[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // No roles given: any logged-in user may enter
    if (!roles || roles.length === 0) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user;
    if (!user) throw new UnauthorizedException('Please login first');

    if (!roles.includes(user.role)) {
      throw new ForbiddenException('You are not allowed to do this action');
    }
    return true;
  }
}
