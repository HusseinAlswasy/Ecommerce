import { SetMetadata } from "@nestjs/common";
import { RoleEnum } from "../enum/user.enum.js";

// The metadata name that @Roles() writes and AuthorizationGuard reads
export const ROLES_KEY = "roles";

// Puts the allowed roles on a route (or a whole controller):
//   @Roles(RoleEnum.ADMIN)
//   @Roles(RoleEnum.ADMIN, RoleEnum.USER)
// It only stores the roles; AuthorizationGuard is what checks them.
export const Roles = (...roles: RoleEnum[]) => SetMetadata(ROLES_KEY, roles);
