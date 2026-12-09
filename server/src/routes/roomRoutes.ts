import { Router } from 'express';
import { z } from 'zod';
import { GameSettingsSchema } from '@metrovault/shared';
import { requireAuth } from '../middleware/auth.js';
import {
  createRoom,
  getRoomSummaryByCode,
  joinRoom,
  listPublicRooms,
} from '../services/roomService.js';

export const roomRouter = Router();

const CreateRoomSchema = z.object({
  playerName: z.string().min(1).max(24),
  avatar: z.string().min(1).max(8),
  token: z.string().min(1).max(24),
  tokenColor: z.string().min(4).max(16),
  settings: GameSettingsSchema.partial().optional(),
});

const JoinRoomSchema = z.object({
  playerName: z.string().min(1).max(24),
  avatar: z.string().min(1).max(8),
  token: z.string().min(1).max(24),
  tokenColor: z.string().min(4).max(16),
});

roomRouter.get('/', async (_req, res, next) => {
  try {
    const rooms = await listPublicRooms();
    res.json({ rooms });
  } catch (err) {
    next(err);
  }
});

roomRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const body = CreateRoomSchema.parse(req.body);
    const result = await createRoom(req.auth!, body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

roomRouter.get('/:code', async (req, res, next) => {
  try {
    const room = await getRoomSummaryByCode(String(req.params.code));
    res.json({ room });
  } catch (err) {
    next(err);
  }
});

roomRouter.post('/:code/join', requireAuth, async (req, res, next) => {
  try {
    const body = JoinRoomSchema.parse(req.body);
    const result = await joinRoom(String(req.params.code), req.auth!, body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
