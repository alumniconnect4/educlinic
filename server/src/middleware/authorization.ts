import type { NextFunction, Request, RequestHandler, Response } from 'express';
import {
  ROLE_PERMISSIONS,
  hasPermission,
  hasRole,
  type UserRoleEnum,
} from '../policy/role.js';

/**
 * Requires the authenticated user to meet or exceed the given role or numerical
 * hierarchy level (`0` = SUPER_ADMIN, `1` = ADMIN, `2` = ALUMNI, `3` = USER).
 * Permissions are inherited automatically through the role hierarchy.
 */
export const requireRole = (role: UserRoleEnum | number): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const userRole = req.user.role as UserRoleEnum;
    if (!hasRole(userRole, role)) {
      res.status(403).json({ message: 'Forbidden' });
      return;
    }

    if (typeof role !== 'number') {
      const rolePermissions = ROLE_PERMISSIONS[role];
      if (
        rolePermissions &&
        ![...rolePermissions].every((p) => hasPermission(userRole, p))
      ) {
        res.status(403).json({ message: 'Forbidden' });
        return;
      }
    }

    next();
  };
};
