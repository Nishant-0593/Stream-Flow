

import type { Request, Response } from 'express';
import * as authService from '../services/auth.service.js';
import type { RegisterInput, LoginInput, UpdateProfileInput } from '@streamvault/shared';


const isProd = process.env.NODE_ENV === 'production';

const REFRESH_COOKIE_BASE = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
  path: '/api/auth',
};

const REFRESH_COOKIE_OPTIONS = {
  ...REFRESH_COOKIE_BASE,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};


export async function register(req: Request, res: Response) {
  const input = req.body as RegisterInput;
  const { user, accessToken, refreshToken } = await authService.register(input);

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
  res.status(201).json({ user, accessToken });
}


export async function login(req: Request, res: Response) {
  const input = req.body as LoginInput;
  const { user, accessToken, refreshToken } = await authService.login(input);

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
  res.json({ user, accessToken });
}


export async function refresh(req: Request, res: Response) {
  const token = req.cookies?.refreshToken;
  if (!token) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'No refresh token' } });
    return;
  }

  const { accessToken, refreshToken, user } = await authService.refreshTokens(token);
  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
  res.json({ accessToken, user });
}


export async function logout(_req: Request, res: Response) {
  res.clearCookie('refreshToken', REFRESH_COOKIE_BASE);
  res.json({ message: 'Logged out' });
}


export async function me(req: Request, res: Response) {
  const user = await authService.getUserById(req.userId!);
  res.json({ user });
}

export async function updateAvatar(req: Request, res: Response) {
  const user = await authService.updateAvatar(req.userId!, req.body.avatarUrl);
  res.json({ user });
}

export async function updateProfile(req: Request, res: Response) {
  const input = req.body as UpdateProfileInput;
  const user = await authService.updateProfile(req.userId!, input);
  res.json({ user });
}
