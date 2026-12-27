import {
  UserRole,
  type UserRole as UserRoleEnum,
} from '../../generated/prisma/enums.js';
import {
  ALL_PERMISSIONS,
  Permission,
  type PermissionType,
} from './permission.js';

/**
 * Numerical role hierarchy (0 = highest privilege).
 * 0: SUPER_ADMIN, 1: ADMIN, 2: ALUMNI, 3: USER
 */
export const RoleLevel: Record<UserRoleEnum, number> = {
  [UserRole.SUPER_ADMIN]: 0,
  [UserRole.ADMIN]: 1,
  [UserRole.ALUMNI]: 2,
  [UserRole.USER]: 3,
} as const;

export { UserRole };
export type { UserRoleEnum };

const USER_PERMISSIONS: readonly PermissionType[] = [
  Permission.READ_ME,
  Permission.READ_USER,
  Permission.UPDATE_PROFILE,
  Permission.BLOCK_USER,
  Permission.READ_POST,
  Permission.CREATE_POST,
  Permission.LIKE_POST,
  Permission.COMMENT_POST,
  Permission.DELETE_POST,
  Permission.READ_FOLLOW,
  Permission.MANAGE_FOLLOW,
  Permission.ACCESS_CHAT,
  Permission.READ_EVENT,
  Permission.REGISTER_EVENT,
  Permission.READ_GALLERY,
];

const ALUMNI_PERMISSIONS: readonly PermissionType[] = [...USER_PERMISSIONS];

const ADMIN_PERMISSIONS: readonly PermissionType[] = [
  ...ALUMNI_PERMISSIONS,
  Permission.CREATE_USER,
  Permission.CREATE_EVENT,
  Permission.UPDATE_EVENT,
  Permission.DELETE_EVENT,
  Permission.MANAGE_EVENT_REGISTRATIONS,
  Permission.CREATE_GALLERY,
  Permission.UPDATE_GALLERY,
  Permission.DELETE_GALLERY,
  Permission.MANAGE_GALLERY_IMAGES,
  Permission.MANAGE_ADMIN_PROFILE,
  Permission.MANAGE_USERS,
  Permission.MANAGE_PENDING_REQUESTS,
  Permission.VIEW_ANALYTICS,
  Permission.MANAGE_TICKETS,
];

export const ROLE_PERMISSIONS: Record<
  UserRoleEnum,
  ReadonlySet<PermissionType>
> = {
  [UserRole.SUPER_ADMIN]: new Set(ALL_PERMISSIONS),
  [UserRole.ADMIN]: new Set(ADMIN_PERMISSIONS),
  [UserRole.ALUMNI]: new Set(ALUMNI_PERMISSIONS),
  [UserRole.USER]: new Set(USER_PERMISSIONS),
};

export const getRoleLevel = (role: UserRoleEnum): number =>
  RoleLevel[role] ?? Number.MAX_SAFE_INTEGER;

export const hasRole = (
  userRole: UserRoleEnum,
  requiredRole: UserRoleEnum | number
): boolean => {
  const requiredLevel =
    typeof requiredRole === 'number'
      ? requiredRole
      : getRoleLevel(requiredRole);
  return getRoleLevel(userRole) <= requiredLevel;
};

export const hasPermission = (
  userRole: UserRoleEnum,
  permission: PermissionType
): boolean => {
  if (getRoleLevel(userRole) === RoleLevel[UserRole.SUPER_ADMIN]) {
    return true;
  }
  return ROLE_PERMISSIONS[userRole]?.has(permission) ?? false;
};
