import { applyDecorators, SetMetadata, UseGuards } from "@nestjs/common";
import { RoleEnum } from "../enum/user.enum.js";
import { AuthenticationGuard } from "../guards/authentication.guards.js";
import { AuthorizationGuard } from "../guards/authorization.guard.js";
import { Roles } from "./roles.decorator.js";

export const token_Key = (key: string, value: any) => {
  return SetMetadata(key, value);
};

// Login check + role check in one decorator:
//   @Auth()                 -> any logged-in user
//   @Auth(RoleEnum.ADMIN)   -> admins only
// Order matters: AuthenticationGuard sets req.user, then AuthorizationGuard checks its role.
export const Auth = ({ key, value, roles = [] }: { key?: string; value?: any; roles?: RoleEnum[] } = {},) => {
  return applyDecorators(
    Roles(...roles),
    UseGuards(AuthenticationGuard, AuthorizationGuard),
  );
};
