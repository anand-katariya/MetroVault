import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import {
  createGuestSession,
  getAuthUserByPayload,
  loginUser,
  loginWithGoogle,
  registerUser,
} from '../services/authService.js';

export const authRouter = Router();

const GuestSchema = z.object({
  displayName: z.string().min(1).max(24).default('Guest'),
  avatar: z.string().min(1).max(8).default('🦊'),
});

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
  displayName: z.string().min(2).max(24),
  avatar: z.string().min(1).max(8).default('🦊'),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const GoogleSchema = z.object({
  idToken: z.string().min(1),
});

authRouter.post('/guest', async (req, res, next) => {
  try {
    const body = GuestSchema.parse(req.body);
    const result = await createGuestSession(body.displayName, body.avatar);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/register', async (req, res, next) => {
  try {
    const body = RegisterSchema.parse(req.body);
    const result = await registerUser(
      body.email,
      body.password,
      body.displayName,
      body.avatar
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = LoginSchema.parse(req.body);
    const result = await loginUser(body.email, body.password);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/google', async (req, res, next) => {
  try {
    const body = GoogleSchema.parse(req.body);
    const result = await loginWithGoogle(body.idToken);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getAuthUserByPayload(req.auth!);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});
