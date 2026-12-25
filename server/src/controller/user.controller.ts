import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import {
  getCache,
  setCache,
  generateUserListCacheKey,
  invalidateUsersCache,
  invalidatePostsCache,
} from '../config/cache.js';
import { parsePgInt } from '../utils/validation.js';
import cloudinary from '../config/cloudinary.js';
import {
  DEFAULT_AVATAR_URL,
  isBase64Image,
  validateImageFormat,
} from '../utils/constants.js';
import { enqueueUserImageUpload } from '../services/queue.service.js';

const formatCloudinaryAvatar = (
  url?: string | null,
  size = 160
): string | null => {
  if (!url) return null;
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    const uploadIndex = url.indexOf('/upload/');
    if (uploadIndex !== -1) {
      const prefix = url.substring(0, uploadIndex + 8);
      const rest = url.substring(uploadIndex + 8);
      const transform = `c_fill,g_face,w_${size},h_${size},q_auto,f_auto/`;
      if (
        rest.startsWith('c_fill') ||
        rest.startsWith('w_') ||
        rest.startsWith('c_scale') ||
        rest.startsWith('c_crop')
      ) {
        return prefix + transform + rest.replace(/^[^/]+\//, '');
      }
      return prefix + transform + rest;
    }
  }
  return url;
};

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const search = ((req.query.search as string) || '').trim();
    const roleQuery = ((req.query.role as string) || '').trim();
    const excludeDevs =
      req.query.excludeDevs === 'true' || req.query.excludeDevs === '1';
    const refresh = req.query.refresh === 'true' || req.query.refresh === '1';
    const limit = Math.min(parsePgInt(req.query.limit, 16) || 16, 50);
    const skip = parsePgInt(req.query.skip, 0) || 0;

    const cacheKey = generateUserListCacheKey(
      userId,
      limit,
      skip,
      search,
      excludeDevs,
      roleQuery
    );
    if (!refresh) {
      const cachedData = await getCache<any>(cacheKey);
      if (cachedData) {
        return res.json(cachedData);
      }
    }

    const whereClause: any = {
      isVerified: true,
    };
    let followingIdsSet = new Set<number>();

    if (excludeDevs && !search) {
      whereClause.isDeveloper = false;
    }

    if (
      roleQuery &&
      ['USER', 'ALUMNI', 'ADMIN', 'SUPER_ADMIN'].includes(roleQuery)
    ) {
      whereClause.role = roleQuery;
    }

    if (userId) {
      const [following, blockers] = await Promise.all([
        prisma.follow.findMany({
          where: { followerId: userId },
          select: { followingId: true },
        }),
        prisma.block.findMany({
          where: { blockedId: userId },
          select: { blockerId: true },
        }),
      ]);

      followingIdsSet = new Set(following.map((f) => f.followingId));
      const blockerIds = blockers.map((b) => b.blockerId);
      const excludedIds = [userId, ...blockerIds];

      if (!search) {
        excludedIds.push(...Array.from(followingIdsSet));
      }

      whereClause.id = { notIn: excludedIds };
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { developerTitle: { contains: search, mode: 'insensitive' } },
        { bio: { contains: search, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      take: limit,
      skip: skip,
      select: {
        id: true,
        name: true,
        role: true,
        schoolCategory: true,
        avatarUrl: true,
        bio: true,
        isVerified: true,
        isDeveloper: true,
        developerTitle: true,
      },
      orderBy: [{ role: 'asc' }, { id: 'desc' }],
    });

    let total = 0;
    if (skip === 0 && users.length < limit) {
      total = users.length;
    } else {
      total = await prisma.user.count({ where: whereClause });
    }

    const formattedUsers = users.map((u) => ({
      ...u,
      avatarUrl: formatCloudinaryAvatar(u.avatarUrl, 160),
      isFollowed: followingIdsSet.has(u.id),
      isVerified: Boolean(
        u.isVerified ||
        u.isDeveloper ||
        u.role === 'ADMIN' ||
        u.role === 'SUPER_ADMIN'
      ),
    }));

    const responsePayload = { users: formattedUsers, total };
    await setCache(cacheKey, responsePayload, 300);

    res.json(responsePayload);
  } catch (err: any) {
    if (err?.code === 'P2020') {
      return res
        .status(400)
        .json({ message: 'Value out of range for integer type' });
    }
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getDevelopers = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    let followingIdsSet = new Set<number>();
    if (userId) {
      const following = await prisma.follow.findMany({
        where: { followerId: userId },
        select: { followingId: true },
      });
      followingIdsSet = new Set(following.map((f) => f.followingId));
    }

    const developers = await prisma.user.findMany({
      where: {
        isDeveloper: true,
        isVerified: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        schoolCategory: true,
        avatarUrl: true,
        bio: true,
        socialLink: true,
        isVerified: true,
        isDeveloper: true,
        developerTitle: true,
      },
      orderBy: [{ id: 'asc' }],
    });

    const formattedDevelopers = developers.map((d) => ({
      ...d,
      avatarUrl: formatCloudinaryAvatar(d.avatarUrl, 160),
      isFollowed: followingIdsSet.has(d.id),
      developerTitle: d.developerTitle || 'Developer',
      isDeveloper: true,
    }));

    res.json({ developers: formattedDevelopers });
  } catch (err: any) {
    console.error('Error fetching developers:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    const userId = parsePgInt(req.params.id);
    if (!userId) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        schoolCategory: true,
        avatarUrl: true,
        bio: true,
        gender: true,
        socialLink: true,
        isVerified: true,
        isDeveloper: true,
        developerTitle: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentUserId = req.user?.id;
    if (currentUserId && currentUserId !== userId) {
      const hasBlockedMe = await prisma.block.findUnique({
        where: {
          blockerId_blockedId: { blockerId: userId, blockedId: currentUserId },
        },
      });
      if (hasBlockedMe) {
        return res.status(404).json({ message: 'User not found' });
      }
    }

    res.json({
      user: {
        ...user,
        avatarUrl: formatCloudinaryAvatar(user.avatarUrl, 400),
        isVerified: Boolean(
          user.isVerified ||
          user.isDeveloper ||
          user.role === 'ADMIN' ||
          user.role === 'SUPER_ADMIN'
        ),
      },
    });
  } catch (err: any) {
    if (err?.code === 'P2020') {
      return res
        .status(400)
        .json({ message: 'Value out of range for integer type' });
    }
    console.error('Error getting user by ID:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const blockUser = async (req: Request, res: Response) => {
  try {
    const currentUserId = req.user?.id;
    const targetUserId = parsePgInt(req.params.id);

    if (!currentUserId || !targetUserId) {
      return res.status(400).json({ message: 'Invalid user IDs' });
    }

    if (currentUserId === targetUserId) {
      return res.status(400).json({ message: 'You cannot block yourself' });
    }

    await prisma.block.create({
      data: {
        blockerId: currentUserId,
        blockedId: targetUserId,
      },
    });

    await prisma.follow.deleteMany({
      where: {
        OR: [
          { followerId: currentUserId, followingId: targetUserId },
          { followerId: targetUserId, followingId: currentUserId },
        ],
      },
    });

    await invalidateUsersCache();

    return res.status(200).json({ message: 'User blocked successfully' });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(400).json({ message: 'User is already blocked' });
    }
    console.error('Error blocking user:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const unblockUser = async (req: Request, res: Response) => {
  try {
    const currentUserId = req.user?.id;
    const targetUserId = parsePgInt(req.params.id);

    if (!currentUserId || !targetUserId) {
      return res.status(400).json({ message: 'Invalid user IDs' });
    }

    await prisma.block.deleteMany({
      where: {
        blockerId: currentUserId,
        blockedId: targetUserId,
      },
    });

    await invalidateUsersCache();

    return res.status(200).json({ message: 'User unblocked successfully' });
  } catch (err) {
    console.error('Error unblocking user:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const currentUserId = req.user?.id;
    if (!currentUserId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const {
      name,
      bio,
      gender,
      socialLink,
      avatarUrl,
      phoneNumber,
      course,
      batchFrom,
      batchTo,
      schoolCategory,
    } = req.body;

    if (course && typeof course === 'string' && course.length > 50) {
      return res
        .status(400)
        .json({ message: 'Course must be 50 characters or less' });
    }
    if (batchFrom && typeof batchFrom === 'string' && batchFrom.length > 30) {
      return res
        .status(400)
        .json({ message: 'Batch (From) must be 30 characters or less' });
    }
    if (batchTo && typeof batchTo === 'string' && batchTo.length > 30) {
      return res
        .status(400)
        .json({ message: 'Batch (To) must be 30 characters or less' });
    }
    if (
      phoneNumber &&
      typeof phoneNumber === 'string' &&
      phoneNumber.length > 20
    ) {
      return res
        .status(400)
        .json({ message: 'Phone number must be 20 characters or less' });
    }

    if (avatarUrl) {
      const avatarCheck = validateImageFormat(avatarUrl, 'Avatar');
      if (!avatarCheck.valid) {
        return res.status(400).json({ message: avatarCheck.message });
      }
    }

    const validSchoolCategories = [
      'School_of_Engineering',
      'School_of_Sciences',
      'School_of_Agriculture',
      'School_of_Business_Studies',
      'School_of_Commerce',
      'School_of_Management',
      'School_of_Computer_Applications',
      'School_of_Humanities',
      'School_of_Education',
      'School_of_Law',
      'School_of_Pharmacy',
      'Baba_Farid_Senior_Secondary_School',
    ];

    const isAvatarBase64 = isBase64Image(avatarUrl);
    const finalAvatarUrl = isAvatarBase64 ? undefined : avatarUrl;

    if (isAvatarBase64) {
      await enqueueUserImageUpload(
        currentUserId,
        avatarUrl,
        'avatarUrl',
        'avatars'
      );
    }

    const isAdmin =
      req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN';

    const updatedUser = await prisma.user.update({
      where: { id: currentUserId },
      data: {
        ...(name && { name }),
        ...(finalAvatarUrl !== undefined && { avatarUrl: finalAvatarUrl }),
        bio,
        gender,
        socialLink,
        ...(phoneNumber !== undefined && {
          phoneNumber: phoneNumber ? String(phoneNumber).trim() : null,
        }),
        ...(course !== undefined && {
          course: course ? String(course).trim() : null,
        }),
        ...(batchFrom !== undefined && {
          batchFrom: batchFrom ? String(batchFrom).trim() : null,
        }),
        ...(batchTo !== undefined && {
          batchTo: batchTo ? String(batchTo).trim() : null,
        }),
        ...(isAdmin &&
          schoolCategory !== undefined && {
            schoolCategory: validSchoolCategories.includes(schoolCategory)
              ? (schoolCategory as any)
              : null,
          }),
      },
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

    await Promise.all([invalidateUsersCache(), invalidatePostsCache()]);

    return res.status(200).json({
      message: 'Profile updated successfully',
      user: {
        ...updatedUser,
        avatarUrl: formatCloudinaryAvatar(
          updatedUser.avatarUrl || DEFAULT_AVATAR_URL,
          400
        ),
      },
    });
  } catch (err) {
    console.error('Error updating profile:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
