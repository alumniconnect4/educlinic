import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { getSession } from '../config/cache.js';
import type { User } from '../../generated/prisma/browser.js';
import { type UserRole as UserRoleEnum } from '../../generated/prisma/enums.js';
import { ROLE_PERMISSIONS, getRoleLevel } from '../policy/role.js';
import type { PermissionType } from '../policy/permission.js';

export type AuthenticatedUser = Pick<
  User,
  | 'id'
  | 'name'
  | 'email'
  | 'role'
  | 'schoolCategory'
  | 'phoneNumber'
  | 'course'
  | 'batchFrom'
  | 'batchTo'
  | 'isVerified'
  | 'bio'
  | 'gender'
  | 'socialLink'
  | 'createdAt'
> & {
  avatarUrl?: string | null;
  isDeveloper?: boolean;
  developerTitle?: string | null;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      permissionLevel?: number | undefined;
      permissions?: ReadonlySet<PermissionType> | undefined;
      sessionId?: string | undefined;
      token?: string | undefined;
    }
  }
}

const isJwt = (token?: string): token is string =>
  typeof token === 'string' && token.split('.').length === 3;

const extractBearerToken = (authHeader?: string): string | undefined => {
  if (!authHeader?.startsWith('Bearer ')) return undefined;
  const raw = authHeader.slice(7).trim();
  if (
    !raw ||
    raw === 'undefined' ||
    raw === 'null' ||
    raw === '[object Object]'
  ) {
    return undefined;
  }
  return raw;
};

const verifyJwtUserId = (token: string): number | undefined => {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
      id?: number;
      role?: string;
    };
    return typeof decoded?.id === 'number' ? decoded.id : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Authenticates incoming requests via Bearer token (JWT or session ID)
 * or fallback cookies (`token`, `sessionId`), attaching `req.user` and its
 * numerical `req.permissionLevel` (0 = SUPER_ADMIN, 1 = ADMIN, 2 = ALUMNI, 3 = USER).
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const bearerToken = extractBearerToken(req.headers.authorization);
    const cookieToken = req.cookies?.token as string | undefined;
    const cookieSessionId = req.cookies?.sessionId as string | undefined;

    let userId: number | undefined;
    let matchedSessionId: string | undefined;
    let matchedToken: string | undefined;

    // 1. Explicit Authorization header takes precedence over ambient cookies
    if (bearerToken) {
      if (isJwt(bearerToken)) {
        userId = verifyJwtUserId(bearerToken);
        if (userId) matchedToken = bearerToken;
      } else {
        const session = await getSession(bearerToken);
        if (session?.id) {
          userId = session.id;
          matchedSessionId = bearerToken;
        }
      }
    }

    // 2. Fall back to JWT cookie
    if (!userId && cookieToken && isJwt(cookieToken)) {
      userId = verifyJwtUserId(cookieToken);
      if (userId) matchedToken = cookieToken;
    }

    // 3. Fall back to session cookie
    if (!userId && cookieSessionId) {
      const session = await getSession(cookieSessionId);
      if (session?.id) {
        userId = session.id;
        matchedSessionId = cookieSessionId;
      }
    }

    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        schoolCategory: true,
        phoneNumber: true,
        course: true,
        batchFrom: true,
        batchTo: true,
        isVerified: true,
        avatarUrl: true,
        bio: true,
        gender: true,
        socialLink: true,
        isDeveloper: true,
        developerTitle: true,
        createdAt: true,
      },
    });

    if (!user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const userRole = user.role as UserRoleEnum;
    req.user = user;
    req.permissionLevel = getRoleLevel(userRole);
    req.permissions = ROLE_PERMISSIONS[userRole];
    req.sessionId = matchedSessionId;
    req.token = matchedToken;
    next();
  } catch (err) {
    console.error('Authentication failed:', err);
    res.status(401).json({ message: 'Unauthorized' });
  }
};
