import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';
import { env } from '../src/config/env.js';
import { prisma } from '../src/config/db.js';
import { authenticate } from '../src/middleware/authentication.js';
import { requireRole } from '../src/middleware/authorization.js';

const createMockRes = () => {
  const res: any = {
    statusCode: 200,
    body: undefined,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res as Response & { statusCode: number; body: any };
};

const stubPrismaModel = <K extends keyof typeof prisma>(
  model: K,
  methods: Record<string, (...args: any[]) => any>
) => {
  const original = Object.getOwnPropertyDescriptor(prisma, model);
  Object.defineProperty(prisma, model, {
    value: methods,
    configurable: true,
    writable: true,
  });
  return () => {
    if (original) {
      Object.defineProperty(prisma, model, original);
    } else {
      delete (prisma as any)[model];
    }
  };
};

const makeUser = (
  id: number,
  role: 'SUPER_ADMIN' | 'ADMIN' | 'ALUMNI' | 'USER'
) => ({
  id,
  name: `User ${id}`,
  email: `user${id}@example.com`,
  role,
  schoolCategory: null,
  phoneNumber: null,
  course: null,
  batchFrom: null,
  batchTo: null,
  isVerified: true,
  avatarUrl: null,
  bio: null,
  gender: null,
  socialLink: null,
  isDeveloper: false,
  developerTitle: null,
  createdAt: new Date(),
});

describe('Middleware: authenticate & requireRole', () => {
  it('returns 401 when no token or session cookie is provided', async () => {
    const req = { headers: {}, cookies: {} } as unknown as Request;
    const res = createMockRes();
    let nextCalled = false;

    await authenticate(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { message: 'Unauthorized' });
  });

  it('returns 401 for an invalid JWT Bearer token', async () => {
    const req = {
      headers: { authorization: 'Bearer invalid.jwt.token' },
      cookies: {},
    } as unknown as Request;
    const res = createMockRes();
    let nextCalled = false;

    await authenticate(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  it('authenticates a valid JWT Bearer token and sets req.user & req.permissionLevel', async () => {
    const token = jwt.sign(
      { id: 10, role: 'SUPER_ADMIN' },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '1h' }
    );
    const restore = stubPrismaModel('user', {
      findUnique: async () => makeUser(10, 'SUPER_ADMIN'),
    });

    try {
      const req = {
        headers: { authorization: `Bearer ${token}` },
        cookies: {},
      } as unknown as Request;
      const res = createMockRes();
      let nextCalled = false;

      await authenticate(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true);
      assert.equal(req.user?.id, 10);
      assert.equal(req.user?.role, 'SUPER_ADMIN');
      assert.equal(req.permissionLevel, 0);
    } finally {
      restore();
    }
  });

  it('enforces hierarchical role levels in requireRole', () => {
    const adminOnly = requireRole('ADMIN');
    const superAdminOnly = requireRole('SUPER_ADMIN');
    const levelOne = requireRole(1);

    // USER (level 3) blocked from ADMIN (level 1)
    {
      const req = { user: makeUser(1, 'USER') } as unknown as Request;
      const res = createMockRes();
      let nextCalled = false;
      adminOnly(req, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 403);
    }

    // ADMIN (level 1) blocked from SUPER_ADMIN (level 0)
    {
      const req = { user: makeUser(2, 'ADMIN') } as unknown as Request;
      const res = createMockRes();
      let nextCalled = false;
      superAdminOnly(req, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 403);
    }

    // SUPER_ADMIN (level 0) allowed on ADMIN (level 1) and numeric level 1
    {
      const req = { user: makeUser(3, 'SUPER_ADMIN') } as unknown as Request;
      const res = createMockRes();
      let nextCalled = false;
      levelOne(req, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);
    }
  });
});
