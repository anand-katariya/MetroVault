import { Router } from 'express';
import { BOARD_MAPS } from '@metrovault/shared';
import { prisma } from '../config/prisma.js';

export function createHealthRouter(getOnlineCount: () => number) {
  const router = Router();

  router.get('/', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        status: 'ok',
        db: 'connected',
        uptimeSec: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({ status: 'degraded', db: 'disconnected' });
    }
  });

  router.get('/stats', async (_req, res) => {
    const activeRooms = await prisma.gameRoom
      .count({ where: { status: { in: ['LOBBY', 'IN_GAME'] } } })
      .catch(() => 0);

    res.json({
      onlinePlayers: getOnlineCount(),
      activeRooms,
      mapsCount: BOARD_MAPS.length,
    });
  });

  return router;
}
