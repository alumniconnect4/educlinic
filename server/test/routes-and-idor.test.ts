import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { prisma } from '../src/config/db.js';

let server: http.Server;
let baseUrl: string;

const signToken = (id: number, role: string) =>
  jwt.sign({ id, role }, env.JWT_ACCESS_SECRET, { expiresIn: '1h' });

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

const mockUserRecord = (
  id: number,
  role: 'SUPER_ADMIN' | 'ADMIN' | 'ALUMNI' | 'USER',
  schoolCategory: string | null = null
) => ({
  id,
  name: `${role} ${id}`,
  email: `${role.toLowerCase()}${id}@example.com`,
  role,
  schoolCategory,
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

describe('API Routes & IDOR Security Checks', () => {
  before(async () => {
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as { status: string };
    assert.equal(data.status, 'ok');
  });

  it('POST /api/auth/register rejects ADMIN and SUPER_ADMIN roles with 403', async () => {
    for (const role of ['ADMIN', 'SUPER_ADMIN']) {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Test',
          email: 'test@example.com',
          password: 'Password123!',
          role,
          schoolCategory: 'School_of_Engineering',
          phoneNumber: '9876543210',
          course: 'BTech',
          batchFrom: '2020',
          batchTo: '2024',
        }),
      });
      assert.equal(res.status, 403);
    }
  });

  it('POST /api/admin-portal/register requires SUPER_ADMIN (401 unauth, 403 for ADMIN, 201 for SUPER_ADMIN)', async () => {
    // 1. Unauthenticated
    const unauthRes = await fetch(`${baseUrl}/api/admin-portal/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(unauthRes.status, 401);

    const adminToken = signToken(2, 'ADMIN');
    const restoreUser = stubPrismaModel('user', {
      findUnique: async (args: any) => {
        if (args?.where?.id === 2) return mockUserRecord(2, 'ADMIN');
        if (args?.where?.id === 1) return mockUserRecord(1, 'SUPER_ADMIN');
        return null;
      },
      create: async (args: any) => ({
        id: 99,
        ...args.data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    });

    try {
      // 2. ADMIN role -> 403 Forbidden
      const forbiddenRes = await fetch(`${baseUrl}/api/admin-portal/register`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: 'New Admin',
          email: 'newadmin@example.com',
          password: 'Password123!',
          role: 'ADMIN',
        }),
      });
      assert.equal(forbiddenRes.status, 403);

      // 3. SUPER_ADMIN role -> 201 Created
      const superToken = signToken(1, 'SUPER_ADMIN');
      const okRes = await fetch(`${baseUrl}/api/admin-portal/register`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${superToken}`,
        },
        body: JSON.stringify({
          name: 'New Admin',
          email: 'newadmin@example.com',
          password: 'Password123!',
          role: 'ADMIN',
        }),
      });
      assert.equal(okRes.status, 201);
    } finally {
      restoreUser();
    }
  });

  it('IDOR check: DELETE /api/posts/:id blocks deleting another user post (403)', async () => {
    const userToken = signToken(10, 'USER');
    const restoreUser = stubPrismaModel('user', {
      findUnique: async () => mockUserRecord(10, 'USER'),
    });
    const restorePost = stubPrismaModel('post', {
      findUnique: async () => ({
        id: 55,
        createdById: 999,
      }),
    });

    try {
      const res = await fetch(`${baseUrl}/api/posts/55`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${userToken}` },
      });
      assert.equal(res.status, 403);
    } finally {
      restoreUser();
      restorePost();
    }
  });

  it('IDOR check: DELETE /api/chat/messages/:messageId blocks deleting another user message (403)', async () => {
    const userToken = signToken(10, 'USER');
    const restoreUser = stubPrismaModel('user', {
      findUnique: async () => mockUserRecord(10, 'USER'),
    });
    const restoreMessage = stubPrismaModel('message', {
      findUnique: async () => ({
        id: 77,
        senderId: 999,
        receiverId: 10,
      }),
    });

    try {
      const res = await fetch(`${baseUrl}/api/chat/messages/77`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${userToken}` },
      });
      assert.equal(res.status, 403);
    } finally {
      restoreUser();
      restoreMessage();
    }
  });

  it('IDOR check: DELETE /api/events/delete/:id blocks lower/equal-role non-owner ADMIN (403)', async () => {
    const adminToken = signToken(2, 'ADMIN');
    const restoreUser = stubPrismaModel('user', {
      findUnique: async () => mockUserRecord(2, 'ADMIN'),
    });
    const restoreEvent = stubPrismaModel('event', {
      findUnique: async () => ({
        id: 12,
        createdById: 1,
        createdBy: { id: 1, role: 'SUPER_ADMIN' },
      }),
    });

    try {
      const res = await fetch(`${baseUrl}/api/events/delete/12`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${adminToken}` },
      });
      assert.equal(res.status, 403);
    } finally {
      restoreUser();
      restoreEvent();
    }
  });

  it('IDOR vulnerability: DELETE /api/events/registrations/:id allows any ADMIN to delete any registration without event ownership check', async () => {
    const adminToken = signToken(2, 'ADMIN');
    const restoreUser = stubPrismaModel('user', {
      findUnique: async () => mockUserRecord(2, 'ADMIN'),
    });
    const restoreReg = stubPrismaModel('registration', {
      delete: async () => ({ id: 500 }),
    });

    try {
      const res = await fetch(`${baseUrl}/api/events/registrations/500`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${adminToken}` },
      });
      // Documents existing IDOR: returns 200 without verifying event ownership/canManageEvent
      assert.equal(res.status, 200);
    } finally {
      restoreUser();
      restoreReg();
    }
  });
});
