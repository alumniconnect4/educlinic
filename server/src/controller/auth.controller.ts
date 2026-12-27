import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { config } from '../config/index.js';
import {
  cacheUser,
  getUserFromCache,
  storeSession,
  deleteSession,
  invalidateUsersCache,
} from '../config/cache.js';
import type { User } from '../../generated/prisma/browser.js';
import { prisma } from '../config/db.js';
import {
  DEFAULT_AVATAR_URL,
  isBase64Image,
  validateImageFormat,
} from '../utils/constants.js';
import { enqueueUserImageUpload } from '../services/queue.service.js';

export const register = async (req: Request, res: Response) => {
  try {
    const {
      name,
      email,
      password,
      role,
      schoolCategory,
      phoneNumber,
      course,
      batchFrom,
      batchTo,
      avatarUrl,
      idCardUrl,
      degreeUrl,
    } = req.body;

    if (
      !name ||
      !email ||
      !password ||
      !role ||
      !schoolCategory ||
      !phoneNumber ||
      !course ||
      !batchFrom ||
      !batchTo
    ) {
      return res.status(400).json({ message: 'All text fields are required' });
    }

    if (role !== 'USER' && role !== 'ALUMNI') {
      return res.status(403).json({
        message:
          'Forbidden: Public registration is only allowed for USER or ALUMNI roles.',
      });
    }

    // Validate phone number: must be 10-15 digits
    const sanitizedPhone = String(phoneNumber).replace(/[\s\-()+]/g, '');
    if (!/^\d{10,15}$/.test(sanitizedPhone)) {
      return res.status(400).json({
        message: 'Phone number must be a valid number with 10 to 15 digits.',
      });
    }

    // Validate course: max 50 characters
    if (String(course).length > 50) {
      return res.status(400).json({
        message: 'Course name must be 50 characters or less.',
      });
    }

    // Validate batchFrom & batchTo
    const trimmedBatchFrom = String(batchFrom).trim();
    const trimmedBatchTo = String(batchTo).trim();

    if (!trimmedBatchFrom || !trimmedBatchTo) {
      return res.status(400).json({
        message: 'Batch (From) and Batch (To) are required.',
      });
    }

    if (trimmedBatchFrom.length > 30 || trimmedBatchTo.length > 30) {
      return res.status(400).json({
        message: 'Batch fields must be 30 characters or less.',
      });
    }

    const sanitizedBatchFrom = trimmedBatchFrom.slice(0, 30);
    const sanitizedBatchTo = trimmedBatchTo.slice(0, 30);

    if (role === 'USER' && !idCardUrl) {
      return res.status(400).json({
        message: 'ID Card upload is required for Student registration.',
      });
    }

    if (role === 'ALUMNI' && !idCardUrl && !degreeUrl) {
      return res.status(400).json({
        message:
          'Alumni registration requires either an ID Card or Degree Certificate upload.',
      });
    }

    // Validate image formats (strictly reject HEIC and require PNG, JPEG, JPG, or WebP)
    if (avatarUrl) {
      const avatarCheck = validateImageFormat(avatarUrl, 'Profile Avatar');
      if (!avatarCheck.valid) {
        return res.status(400).json({ message: avatarCheck.message });
      }
    }
    if (idCardUrl) {
      const idCardCheck = validateImageFormat(idCardUrl, 'ID Card');
      if (!idCardCheck.valid) {
        return res.status(400).json({ message: idCardCheck.message });
      }
    }
    if (degreeUrl) {
      const degreeCheck = validateImageFormat(degreeUrl, 'Degree Certificate');
      if (!degreeCheck.valid) {
        return res.status(400).json({ message: degreeCheck.message });
      }
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const isAvatarBase64 = isBase64Image(avatarUrl);
    const isIdCardBase64 = isBase64Image(idCardUrl);
    const isDegreeBase64 = isBase64Image(degreeUrl);

    const initialAvatarUrl = isAvatarBase64
      ? DEFAULT_AVATAR_URL
      : avatarUrl?.trim() || DEFAULT_AVATAR_URL;

    const initialIdCardUrl = isIdCardBase64 ? null : idCardUrl || null;
    const initialDegreeUrl = isDegreeBase64 ? null : degreeUrl || null;

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        schoolCategory,
        phoneNumber: phoneNumber
          ? String(phoneNumber).replace(/[\s\-()+]/g, '')
          : null,
        course: course ? String(course).trim().slice(0, 50) : null,
        batchFrom: sanitizedBatchFrom,
        batchTo: sanitizedBatchTo,
        avatarUrl: initialAvatarUrl,
        idCardUrl: initialIdCardUrl,
        degreeUrl: initialDegreeUrl,
      },
    });

    // Enqueue background uploads to Cloudinary for any base64 images
    if (isAvatarBase64) {
      await enqueueUserImageUpload(
        newUser.id,
        avatarUrl,
        'avatarUrl',
        'avatars'
      );
    }
    if (isIdCardBase64) {
      await enqueueUserImageUpload(
        newUser.id,
        idCardUrl,
        'idCardUrl',
        'id_cards'
      );
    }
    if (isDegreeBase64) {
      await enqueueUserImageUpload(
        newUser.id,
        degreeUrl,
        'degreeUrl',
        'degrees'
      );
    }

    await invalidateUsersCache();

    if (newUser.role === 'USER' || newUser.role === 'ALUMNI') {
      return res.status(201).json({
        message:
          'Registration request submitted successfully! Your account is pending administrator review and approval before you can log in.',
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          schoolCategory: newUser.schoolCategory,
          avatarUrl: newUser.avatarUrl,
          course: newUser.course,
          batchFrom: newUser.batchFrom,
          batchTo: newUser.batchTo,
          isVerified: false,
        },
      });
    }

    const sessionId = crypto.randomUUID();
    await storeSession(sessionId, { id: newUser.id, role: newUser.role });
    res.cookie('sessionId', sessionId, { ...config.cookieOptions });

    res.json({
      message: 'User registered successfully',
      sessionId,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        schoolCategory: newUser.schoolCategory,
        avatarUrl: newUser.avatarUrl,
        course: newUser.course,
        batchFrom: newUser.batchFrom,
        batchTo: newUser.batchTo,
        isVerified: true,
      },
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    let user: User | null = await getUserFromCache(email);

    if (!user) {
      user = await prisma.user.findUnique({
        where: { email },
      });
      if (user) {
        await cacheUser(user);
      }
    }

    if (!user) {
      return res.status(404).json({ message: 'Credentials mismatch' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Credentials mismatch' });
    }

    if (!user.isVerified && (user.role === 'USER' || user.role === 'ALUMNI')) {
      // Re-verify against database in case cache was stale when admin approved user
      const dbUser = await prisma.user.findUnique({ where: { email } });
      if (dbUser && dbUser.isVerified) {
        user = dbUser;
        await cacheUser(user);
      }
    }

    if (!user.isVerified && (user.role === 'USER' || user.role === 'ALUMNI')) {
      return res.status(403).json({
        message:
          'Your registration request is pending admin approval. Please wait for an administrator to review and approve your account.',
      });
    }

    const sessionId = crypto.randomUUID();
    await storeSession(sessionId, { id: user.id, role: user.role });
    res.cookie('sessionId', sessionId, { ...config.cookieOptions });

    res.json({
      message: 'User logged in successfully',
      sessionId,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        schoolCategory: user.schoolCategory,
        avatarUrl: user.avatarUrl || DEFAULT_AVATAR_URL,
        isDeveloper: user.isDeveloper,
        developerTitle: user.developerTitle,
      },
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const sessionId = req.cookies?.sessionId;
    if (sessionId) {
      await deleteSession(sessionId);
    }
    res.clearCookie('sessionId', config.cookieOptions);
    res.clearCookie('token', config.cookieOptions);
    res.json({ message: 'User logged out successfully' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const authUser = req.user;
    if (!authUser) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const profile = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        name: true,
        email: true,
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

    if (!profile) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const user = { ...authUser, ...profile };

    let sessionId = req.sessionId;
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      await storeSession(sessionId, { id: user.id, role: user.role });
      res.cookie('sessionId', sessionId, { ...config.cookieOptions });
    }

    res.json({
      user,
      sessionId,
      token: req.token,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};
