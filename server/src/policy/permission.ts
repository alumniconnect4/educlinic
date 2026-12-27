/**
 * Central registry of all application permissions in `resource:action` format.
 */
export const Permission = {
  // Auth & Profile
  READ_ME: 'auth:read_me',

  // Users
  READ_USER: 'user:read',
  CREATE_USER: 'user:create',
  UPDATE_PROFILE: 'user:update_profile',
  BLOCK_USER: 'user:block',

  // Posts & Comments
  READ_POST: 'post:read',
  CREATE_POST: 'post:create',
  LIKE_POST: 'post:like',
  COMMENT_POST: 'post:comment',
  DELETE_POST: 'post:delete',

  // Follow
  READ_FOLLOW: 'follow:read',
  MANAGE_FOLLOW: 'follow:manage',

  // Chat
  ACCESS_CHAT: 'chat:access',

  // Events
  READ_EVENT: 'event:read',
  REGISTER_EVENT: 'event:register',
  CREATE_EVENT: 'event:create',
  UPDATE_EVENT: 'event:update',
  DELETE_EVENT: 'event:delete',
  MANAGE_EVENT_REGISTRATIONS: 'event:manage_registrations',

  // Gallery
  READ_GALLERY: 'gallery:read',
  CREATE_GALLERY: 'gallery:create',
  UPDATE_GALLERY: 'gallery:update',
  DELETE_GALLERY: 'gallery:delete',
  MANAGE_GALLERY_IMAGES: 'gallery:manage_images',

  // Admin Portal
  MANAGE_ADMIN_PROFILE: 'admin:manage_profile',
  CREATE_SUPERADMIN: 'admin:create_superadmin',
  MANAGE_ADMINS: 'admin:manage_admins',
  MANAGE_USERS: 'admin:manage_users',
  MANAGE_PENDING_REQUESTS: 'admin:manage_pending_requests',
  VIEW_ANALYTICS: 'admin:view_analytics',
  MANAGE_TICKETS: 'admin:manage_tickets',
} as const;

export type PermissionType = (typeof Permission)[keyof typeof Permission];

export const ALL_PERMISSIONS: readonly PermissionType[] =
  Object.values(Permission);
