import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/authRoutes.js';
import { mapRouter } from './routes/mapRoutes.js';
import { roomRouter } from './routes/roomRoutes.js';
import { createHealthRouter } from './routes/healthRoutes.js';
import { registerSockets } from './socket/registerSockets.js';

export function createServerApp(options?: { corsOrigin?: string | string[] }) {
  const app = express();
  const server = http.createServer(app);

  const configuredOrigins =
    env.CLIENT_URL.split(',').map((s) => s.trim()).filter(Boolean);

  const corsOriginOption:
    | string
    | string[]
    | ((origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => void) =
    options?.corsOrigin ??
    ((origin, cb) => {
      if (!origin) return cb(null, true);
      if (configuredOrigins.includes(origin) || configuredOrigins.includes('*')) {
        return cb(null, true);
      }
      if (
        env.NODE_ENV !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
      ) {
        return cb(null, true);
      }
      cb(new Error('CORS origin not allowed'));
    });

  const io = new Server(server, {
    cors: {
      origin: corsOriginOption,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: corsOriginOption,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  const { getOnlineCount, stopTimers } = registerSockets(io);

  app.use('/health', createHealthRouter(getOnlineCount));
  app.use('/api/health', createHealthRouter(getOnlineCount));
  app.use('/api/auth', authRouter);
  app.use('/api/maps', mapRouter);
  app.use('/api/rooms', roomRouter);

  app.use(errorHandler);

  return {
    app,
    server,
    io,
    close: async () => {
      stopTimers();
      await new Promise<void>((resolve) => io.close(() => resolve()));
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
