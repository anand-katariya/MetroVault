import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import type { AuthUserDTO } from '@metrovault/shared';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuthTokenPayload } from '../middleware/auth.js';

const googleClient = env.GOOGLE_CLIENT_ID
  ? new OAuth2Client(env.GOOGLE_CLIENT_ID)
  : null;

function signAuthToken(user: AuthUserDTO): string {
  const payload: AuthTokenPayload = {
    sub: user.id,
    isGuest: user.isGuest,
    displayName: user.displayName,
    avatar: user.avatar,
  };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function createGuestSession(
  displayName: string,
  avatar: string
): Promise<{ token: string; user: AuthUserDTO }> {
  const sessionToken = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const guest = await prisma.guestSession.create({
    data: {
      token: sessionToken,
      displayName: displayName.trim().slice(0, 24) || 'Guest',
      avatar: avatar || '🦊',
      expiresAt,
    },
  });

  const user: AuthUserDTO = {
    id: guest.id,
    displayName: guest.displayName,
    avatar: guest.avatar,
    isGuest: true,
  };

  return { token: signAuthToken(user), user };
}

export async function registerUser(
  email: string,
  password: string,
  displayName: string,
  avatar: string
): Promise<{ token: string; user: AuthUserDTO }> {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash,
      displayName: displayName.trim().slice(0, 24) || 'Player',
      avatar: avatar || '🦊',
    },
  });

  const user: AuthUserDTO = {
    id: created.id,
    email: created.email,
    displayName: created.displayName,
    avatar: created.avatar,
    isGuest: false,
  };

  return { token: signAuthToken(user), user };
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ token: string; user: AuthUserDTO }> {
  const normalizedEmail = email.trim().toLowerCase();
  const found = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (!found || !found.passwordHash) {
    throw new AppError('Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(password, found.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const user: AuthUserDTO = {
    id: found.id,
    email: found.email,
    displayName: found.displayName,
    avatar: found.avatar,
    isGuest: false,
  };

  return { token: signAuthToken(user), user };
}

export async function loginWithGoogle(
  idToken: string
): Promise<{ token: string; user: AuthUserDTO }> {
  if (!googleClient || !env.GOOGLE_CLIENT_ID) {
    throw new AppError('Google authentication is not configured on this server', 501);
  }

  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.sub) {
    throw new AppError('Invalid Google token', 401);
  }

  const email = payload.email?.toLowerCase() ?? null;
  let dbUser = await prisma.user.findUnique({ where: { googleId: payload.sub } });
  if (!dbUser && email) {
    dbUser = await prisma.user.findUnique({ where: { email } });
  }

  if (!dbUser) {
    dbUser = await prisma.user.create({
      data: {
        googleId: payload.sub,
        email,
        displayName: (payload.name || 'Google Player').slice(0, 24),
        avatar: '🌟',
      },
    });
  } else if (!dbUser.googleId) {
    dbUser = await prisma.user.update({
      where: { id: dbUser.id },
      data: { googleId: payload.sub },
    });
  }

  const user: AuthUserDTO = {
    id: dbUser.id,
    email: dbUser.email,
    displayName: dbUser.displayName,
    avatar: dbUser.avatar,
    isGuest: false,
  };

  return { token: signAuthToken(user), user };
}

export async function getAuthUserByPayload(
  auth: AuthTokenPayload
): Promise<AuthUserDTO> {
  if (auth.isGuest) {
    const guest = await prisma.guestSession.findUnique({ where: { id: auth.sub } });
    if (!guest || guest.expiresAt < new Date()) {
      throw new AppError('Guest session expired', 401);
    }
    return {
      id: guest.id,
      displayName: guest.displayName,
      avatar: guest.avatar,
      isGuest: true,
    };
  }

  const user = await prisma.user.findUnique({ where: { id: auth.sub } });
  if (!user) {
    throw new AppError('Account not found', 401);
  }
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    avatar: user.avatar,
    isGuest: false,
  };
}
