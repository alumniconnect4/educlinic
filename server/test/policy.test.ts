import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  RoleLevel,
  ROLE_PERMISSIONS,
  UserRole,
  getRoleLevel,
  hasPermission,
  hasRole,
} from '../src/policy/role.js';
import { ALL_PERMISSIONS, Permission } from '../src/policy/permission.js';

describe('Policy: Role Hierarchy & Permissions', () => {
  it('assigns numerical levels 0 (SUPER_ADMIN) through 3 (USER)', () => {
    assert.equal(RoleLevel[UserRole.SUPER_ADMIN], 0);
    assert.equal(RoleLevel[UserRole.ADMIN], 1);
    assert.equal(RoleLevel[UserRole.ALUMNI], 2);
    assert.equal(RoleLevel[UserRole.USER], 3);
    assert.equal(getRoleLevel(UserRole.SUPER_ADMIN), 0);
    assert.equal(getRoleLevel(UserRole.USER), 3);
  });

  it('enforces hierarchical role checks via hasRole', () => {
    // SUPER_ADMIN (0) satisfies all levels
    assert.equal(hasRole(UserRole.SUPER_ADMIN, UserRole.SUPER_ADMIN), true);
    assert.equal(hasRole(UserRole.SUPER_ADMIN, UserRole.ADMIN), true);
    assert.equal(hasRole(UserRole.SUPER_ADMIN, UserRole.ALUMNI), true);
    assert.equal(hasRole(UserRole.SUPER_ADMIN, UserRole.USER), true);
    assert.equal(hasRole(UserRole.SUPER_ADMIN, 0), true);

    // ADMIN (1) satisfies ADMIN, ALUMNI, USER, but not SUPER_ADMIN
    assert.equal(hasRole(UserRole.ADMIN, UserRole.SUPER_ADMIN), false);
    assert.equal(hasRole(UserRole.ADMIN, 0), false);
    assert.equal(hasRole(UserRole.ADMIN, UserRole.ADMIN), true);
    assert.equal(hasRole(UserRole.ADMIN, 1), true);
    assert.equal(hasRole(UserRole.ADMIN, UserRole.USER), true);

    // ALUMNI (2) satisfies ALUMNI, USER, but not ADMIN
    assert.equal(hasRole(UserRole.ALUMNI, UserRole.ADMIN), false);
    assert.equal(hasRole(UserRole.ALUMNI, UserRole.ALUMNI), true);
    assert.equal(hasRole(UserRole.ALUMNI, UserRole.USER), true);

    // USER (3) satisfies only USER
    assert.equal(hasRole(UserRole.USER, UserRole.ALUMNI), false);
    assert.equal(hasRole(UserRole.USER, UserRole.ADMIN), false);
    assert.equal(hasRole(UserRole.USER, UserRole.USER), true);
  });

  it('inherits permissions hierarchically', () => {
    for (const permission of ALL_PERMISSIONS) {
      assert.match(permission, /^[a-z]+:[a-z_]+$/);
      assert.equal(
        hasPermission(UserRole.SUPER_ADMIN, permission),
        true,
        `SUPER_ADMIN should have ${permission}`
      );
    }

    // ADMIN has ADMIN & USER permissions, but not SUPER_ADMIN-only permissions
    assert.equal(hasPermission(UserRole.ADMIN, Permission.CREATE_EVENT), true);
    assert.equal(hasPermission(UserRole.ADMIN, Permission.CREATE_POST), true);
    assert.equal(
      hasPermission(UserRole.ADMIN, Permission.CREATE_SUPERADMIN),
      false
    );

    // USER has base permissions, but not ADMIN permissions
    assert.equal(hasPermission(UserRole.USER, Permission.CREATE_POST), true);
    assert.equal(hasPermission(UserRole.USER, Permission.CREATE_EVENT), false);

    // ALUMNI inherits all USER permissions
    for (const perm of ROLE_PERMISSIONS[UserRole.USER]) {
      assert.equal(ROLE_PERMISSIONS[UserRole.ALUMNI].has(perm), true);
    }
  });
});
