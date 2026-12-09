import { Router } from 'express';
import { BOARD_MAPS } from '@metrovault/shared';

export const mapRouter = Router();

mapRouter.get('/', (_req, res) => {
  res.json({ maps: BOARD_MAPS });
});
