

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, type UserDocument } from '../models/User.js';
import { ConflictError, UnauthorizedError } from '../utils/errors.js';
import type { RegisterInput, LoginInput } from '@streamvault/shared';
import type { JwtPayload } from '../middleware/auth.js';


function signAccessToken(user: UserDocument): string {
  const payload: JwtPayload = { sub: user._id.toString(), username: user.username };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as any,
  });
}


function signRefreshToken(user: UserDocument): string {
  const payload: JwtPayload = { sub: user._id.toString(), username: user.username };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as any,
  });
}


export async function register(input: RegisterInput) {
  
  const existing = await User.findOne({
    $or: [{ email: input.email }, { username: input.username }],
  });
  if (existing) {
    const field = existing.email === input.email ? 'email' : 'username';
    throw new ConflictError(`A user with this ${field} already exists`);
  }

  const user = await User.create(input);

  
  const safeUser = user.toJSON();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  return { user: safeUser, accessToken, refreshToken };
}


export async function login(input: LoginInput) {
  
  const trimmed = input.email.trim();
  const user = await User.findOne({
    $or: [
      { email: trimmed.toLowerCase() },
      { username: trimmed },
    ],
  }).select('+password');

  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const isMatch = await user.comparePassword(input.password);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const safeUser = user.toJSON();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  return { user: safeUser, accessToken, refreshToken };
}


export async function refreshTokens(refreshToken: string) {
  try {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as JwtPayload;
    const user = await User.findById(payload.sub);
    if (!user) throw new UnauthorizedError('User not found');

    const newAccessToken = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user);

    return { accessToken: newAccessToken, refreshToken: newRefreshToken, user: user.toJSON() };
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
}


export async function getUserById(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw new UnauthorizedError('User not found');
  return user.toJSON();
}


export async function getUserByUsername(username: string) {
  const user = await User.findOne({
    $or: [{ username }, { displayName: username }],
  });
  return user?.toJSON() || null;
}

export async function updateAvatar(userId: string, avatarUrl: string) {
  const user = await User.findByIdAndUpdate(
    userId,
    { avatarUrl },
    { new: true },
  );
  if (!user) throw new UnauthorizedError('User not found');
  return user.toJSON();
}
