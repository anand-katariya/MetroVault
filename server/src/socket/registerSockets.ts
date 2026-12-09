import { Server, Socket } from 'socket.io';
import { z } from 'zod';
import { GameSettingsSchema } from '@metrovault/shared';
import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';
import { AuthTokenPayload, verifyJwt } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  addBotToRoom,
  findPlayerForAuth,
  getRoomWithDetails,
  leaveLobbyRoom,
  mapRoomToSummary,
  removeBotFromRoom,
  setPlayerConnectionAndTransferHost,
  updateRoomSettings,
} from '../services/roomService.js';
import {
  checkExpiredAuctionForRoom,
  executePlayerGameAction,
  GameActionInput,
  getGameStateForRoom,
  playAgainInRoom,
  returnRoomToLobby,
  startGameForRoom,
  stepBotActionIfApplicable,
} from '../services/gameService.js';

interface AuthedSocket extends Socket {
  data: {
    auth: AuthTokenPayload;
    roomCode?: string;
    playerId?: string;
  };
}

const roomQueues = new Map<string, Promise<void>>();

function withRoomLock<T>(roomCode: string, fn: () => Promise<T>): Promise<T> {
  const key = roomCode.toUpperCase();
  const prev = roomQueues.get(key) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((res) => {
    release = res;
  });
  roomQueues.set(key, prev.then(() => gate));

  return prev
    .then(fn)
    .finally(() => {
      release();
    });
}

const RoomCodeSchema = z.object({
  roomCode: z.string().min(2).max(12),
});

const ActionBaseSchema = z.object({
  roomCode: z.string().min(2).max(12),
  actionId: z.string().min(1).max(120).optional(),
});

const UpdateSettingsSchema = z.object({
  roomCode: z.string().min(2).max(12),
  settings: GameSettingsSchema,
});

const BotRemoveSchema = z.object({
  roomCode: z.string().min(2).max(12),
  playerId: z.string().min(1),
});

const ChatSendSchema = z.object({
  roomCode: z.string().min(2).max(12),
  content: z.string().min(1).max(300),
});

const SpaceActionSchema = ActionBaseSchema.extend({
  spaceIndex: z.number().int().min(0).max(50),
});

const AuctionBidSchema = ActionBaseSchema.extend({
  amount: z.number().int().positive().max(1000000),
});

const TradeItemsSchema = z.object({
  cash: z.number().int().min(0).max(1000000),
  propertyIndices: z.array(z.number().int().min(0).max(50)).max(40),
});

const TradeProposeSchema = ActionBaseSchema.extend({
  toPlayerId: z.string().min(1),
  offer: TradeItemsSchema,
  request: TradeItemsSchema,
});

const TradeRespondSchema = ActionBaseSchema.extend({
  tradeId: z.string().min(1),
  action: z.enum(['ACCEPT', 'REJECT', 'COUNTER', 'CANCEL']),
  counterOffer: z
    .object({
      offer: TradeItemsSchema,
      request: TradeItemsSchema,
    })
    .optional(),
});

export function registerSockets(io: Server): {
  getOnlineCount: () => number;
  stopTimers: () => void;
} {
  const activeAuctionRooms = new Set<string>();
  const pendingBotTimers = new Set<NodeJS.Timeout>();
  let isStopped = false;

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      (socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, '') ?? undefined);

    if (!token) {
      return next(new Error('Authentication token required'));
    }
    try {
      const auth = verifyJwt(token);
      (socket as AuthedSocket).data.auth = auth;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  async function broadcastChatUpdate(roomId: string, roomCode: string): Promise<void> {
    const latest = await prisma.chatMessage.findMany({
      where: { roomId },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });
    for (const msg of latest.reverse()) {
      io.to(roomCode).emit('chat:new', {
        message: {
          id: msg.id,
          roomId: msg.roomId,
          senderId: msg.senderId,
          senderName: msg.senderName,
          senderAvatar: msg.senderAvatar,
          type: msg.type,
          content: msg.content,
          createdAt: msg.createdAt.toISOString(),
        },
      });
    }
  }

  async function driveBotTurns(roomCode: string): Promise<void> {
    if (isStopped) return;
    const loaded = await getGameStateForRoom(roomCode).catch(() => null);
    if (!loaded || !loaded.room.players.some((p) => p.isBot)) return;

    for (let step = 0; step < 12; step++) {
      if (isStopped) return;
      await new Promise<void>((resolve) => {
        const t = setTimeout(() => {
          pendingBotTimers.delete(t);
          resolve();
        }, 450);
        pendingBotTimers.add(t);
      });
      if (isStopped) return;
      const res = await withRoomLock(roomCode, () => stepBotActionIfApplicable(roomCode));
      if (!res) break;
      if (res.gameState.phase === 'AUCTION') {
        activeAuctionRooms.add(roomCode);
      }
      io.to(roomCode).emit('game:state', { room: res.room, gameState: res.gameState });
      if (res.gameState.phase === 'GAME_OVER') break;
    }
  }

  const auctionTimer = setInterval(async () => {
    for (const roomCode of Array.from(activeAuctionRooms)) {
      try {
        const res = await withRoomLock(roomCode, () =>
          checkExpiredAuctionForRoom(roomCode)
        );
        if (res) {
          io.to(roomCode).emit('game:state', { room: res.room, gameState: res.gameState });
          if (res.gameState.phase !== 'AUCTION') {
            activeAuctionRooms.delete(roomCode);
            void driveBotTurns(roomCode);
          }
        } else {
          const loaded = await getGameStateForRoom(roomCode);
          if (!loaded || loaded.gameState.phase !== 'AUCTION') {
            activeAuctionRooms.delete(roomCode);
          }
        }
      } catch (err) {
        logger.error('Auction timer error', { roomCode, err: String(err) });
      }
    }
  }, 1000);

  io.on('connection', (rawSocket) => {
    const socket = rawSocket as AuthedSocket;
    const auth = socket.data.auth;

    const handleSocketError = (err: unknown) => {
      const msg =
        err instanceof AppError
          ? err.message
          : err instanceof z.ZodError
          ? err.errors.map((e) => e.message).join('; ')
          : 'Action failed';
      socket.emit('error', { error: msg });
    };

    socket.on('room:join_socket', async (raw) => {
      try {
        const { roomCode } = RoomCodeSchema.parse(raw);
        const code = roomCode.toUpperCase();

        await withRoomLock(code, async () => {
          const room = await getRoomWithDetails(code);
          if (!room) throw new AppError('Room not found', 404);

          socket.join(code);
          socket.data.roomCode = code;

          const player = findPlayerForAuth(room.players, auth);
          if (player) {
            socket.data.playerId = player.id;
            if (!player.isConnected) {
              await setPlayerConnectionAndTransferHost(code, player.id, true);
            }
          }

          const refreshed = await getRoomWithDetails(code);
          const summary = mapRoomToSummary(refreshed!);

          socket.emit('room:updated', {
            room: summary,
            myPlayerId: player?.id,
          });
          socket.to(code).emit('room:updated', { room: summary });

          const messages = await prisma.chatMessage.findMany({
            where: { roomId: room.id },
            orderBy: { createdAt: 'asc' },
            take: 80,
          });
          socket.emit('chat:history', {
            messages: messages.map((m) => ({
              id: m.id,
              roomId: m.roomId,
              senderId: m.senderId,
              senderName: m.senderName,
              senderAvatar: m.senderAvatar,
              type: m.type,
              content: m.content,
              createdAt: m.createdAt.toISOString(),
            })),
          });

          const game = await getGameStateForRoom(code);
          if (game) {
            if (game.gameState.phase === 'AUCTION') {
              activeAuctionRooms.add(code);
            }
            socket.emit('game:state', { room: game.room, gameState: game.gameState });
          }
        });
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('room:update_settings', async (raw) => {
      try {
        const { roomCode, settings } = UpdateSettingsSchema.parse(raw);
        const code = roomCode.toUpperCase();
        await withRoomLock(code, async () => {
          const updated = await updateRoomSettings(code, auth, settings);
          io.to(code).emit('room:updated', { room: updated });
        });
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('room:add_bot', async (raw) => {
      try {
        const { roomCode } = RoomCodeSchema.parse(raw);
        const code = roomCode.toUpperCase();
        await withRoomLock(code, async () => {
          const updated = await addBotToRoom(code, auth);
          io.to(code).emit('room:updated', { room: updated });
        });
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('room:remove_bot', async (raw) => {
      try {
        const { roomCode, playerId } = BotRemoveSchema.parse(raw);
        const code = roomCode.toUpperCase();
        await withRoomLock(code, async () => {
          const updated = await removeBotFromRoom(code, auth, playerId);
          io.to(code).emit('room:updated', { room: updated });
        });
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('room:start_game', async (raw) => {
      try {
        const { roomCode } = ActionBaseSchema.parse(raw);
        const code = roomCode.toUpperCase();
        await withRoomLock(code, async () => {
          const { room, gameState } = await startGameForRoom(code, auth);
          io.to(code).emit('game:state', { room, gameState });
        });
        void driveBotTurns(code);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('room:play_again', async (raw) => {
      try {
        const { roomCode } = ActionBaseSchema.parse(raw);
        const code = roomCode.toUpperCase();
        await withRoomLock(code, async () => {
          const { room, gameState } = await playAgainInRoom(code, auth);
          io.to(code).emit('game:state', { room, gameState });
        });
        void driveBotTurns(code);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('room:return_to_lobby', async (raw) => {
      try {
        const { roomCode } = ActionBaseSchema.parse(raw);
        const code = roomCode.toUpperCase();
        await withRoomLock(code, async () => {
          const room = await returnRoomToLobby(code, auth);
          io.to(code).emit('room:updated', { room });
        });
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('room:leave', async (raw) => {
      try {
        const { roomCode } = RoomCodeSchema.parse(raw);
        const code = roomCode.toUpperCase();
        await withRoomLock(code, async () => {
          const { room } = await leaveLobbyRoom(code, auth);
          socket.leave(code);
          socket.data.roomCode = undefined;
          if (room) {
            io.to(code).emit('room:updated', { room });
          }
        });
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('chat:send', async (raw) => {
      try {
        const { roomCode, content } = ChatSendSchema.parse(raw);
        const code = roomCode.toUpperCase();
        const room = await getRoomWithDetails(code);
        if (!room) throw new AppError('Room not found', 404);
        const player = findPlayerForAuth(room.players, auth);
        if (!player) throw new AppError('Join room to chat', 403);

        const saved = await prisma.chatMessage.create({
          data: {
            roomId: room.id,
            userId: auth.isGuest ? null : auth.sub,
            senderId: player.id,
            senderName: player.name,
            senderAvatar: player.avatar,
            type: 'PLAYER',
            content: content.trim(),
          },
        });

        io.to(code).emit('chat:new', {
          message: {
            id: saved.id,
            roomId: saved.roomId,
            senderId: saved.senderId,
            senderName: saved.senderName,
            senderAvatar: saved.senderAvatar,
            type: saved.type,
            content: saved.content,
            createdAt: saved.createdAt.toISOString(),
          },
        });
      } catch (err) {
        handleSocketError(err);
      }
    });

    async function handleGameEvent(roomCode: string, action: GameActionInput) {
      const code = roomCode.toUpperCase();
      const result = await withRoomLock(code, () =>
        executePlayerGameAction(code, auth, action)
      );
      if (result.ignored) return;

      if (result.gameState.phase === 'AUCTION') {
        activeAuctionRooms.add(code);
      } else {
        activeAuctionRooms.delete(code);
      }

      io.to(code).emit('game:state', {
        room: result.room,
        gameState: result.gameState,
      });

      if (result.events.length > 0) {
        await broadcastChatUpdate(result.room.id, code).catch(() => {});
      }

      void driveBotTurns(code);
    }

    socket.on('game:roll', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'ROLL_DICE', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:buy', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'BUY_PROPERTY', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:decline', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'DECLINE_PROPERTY', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:end_turn', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'END_TURN', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:pay_bail', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'PAY_BAIL', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:use_release_card', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'USE_RELEASE_CARD', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:settle_debt', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'SETTLE_DEBT', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:declare_bankruptcy', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'DECLARE_BANKRUPTCY', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:build', (raw) => {
      try {
        const p = SpaceActionSchema.parse(raw);
        handleGameEvent(p.roomCode, {
          type: 'BUILD',
          spaceIndex: p.spaceIndex,
          actionId: p.actionId,
        }).catch(handleSocketError);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:sell_building', (raw) => {
      try {
        const p = SpaceActionSchema.parse(raw);
        handleGameEvent(p.roomCode, {
          type: 'SELL_BUILDING',
          spaceIndex: p.spaceIndex,
          actionId: p.actionId,
        }).catch(handleSocketError);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:mortgage', (raw) => {
      try {
        const p = SpaceActionSchema.parse(raw);
        handleGameEvent(p.roomCode, {
          type: 'MORTGAGE',
          spaceIndex: p.spaceIndex,
          actionId: p.actionId,
        }).catch(handleSocketError);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:unmortgage', (raw) => {
      try {
        const p = SpaceActionSchema.parse(raw);
        handleGameEvent(p.roomCode, {
          type: 'UNMORTGAGE',
          spaceIndex: p.spaceIndex,
          actionId: p.actionId,
        }).catch(handleSocketError);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:auction_bid', (raw) => {
      try {
        const p = AuctionBidSchema.parse(raw);
        handleGameEvent(p.roomCode, {
          type: 'AUCTION_BID',
          amount: p.amount,
          actionId: p.actionId,
        }).catch(handleSocketError);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:auction_pass', (raw) => {
      try {
        const p = ActionBaseSchema.parse(raw);
        handleGameEvent(p.roomCode, { type: 'AUCTION_PASS', actionId: p.actionId }).catch(
          handleSocketError
        );
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:trade_propose', (raw) => {
      try {
        const p = TradeProposeSchema.parse(raw);
        handleGameEvent(p.roomCode, {
          type: 'TRADE_PROPOSE',
          toPlayerId: p.toPlayerId,
          offer: p.offer,
          request: p.request,
          actionId: p.actionId,
        }).catch(handleSocketError);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('game:trade_respond', (raw) => {
      try {
        const p = TradeRespondSchema.parse(raw);
        handleGameEvent(p.roomCode, {
          type: 'TRADE_RESPOND',
          tradeId: p.tradeId,
          action: p.action,
          counterOffer: p.counterOffer,
          actionId: p.actionId,
        }).catch(handleSocketError);
      } catch (err) {
        handleSocketError(err);
      }
    });

    socket.on('disconnect', async () => {
      const code = socket.data.roomCode;
      const playerId = socket.data.playerId;
      if (!code || !playerId) return;

      try {
        await withRoomLock(code, async () => {
          const { room, newHostName } = await setPlayerConnectionAndTransferHost(
            code,
            playerId,
            false
          );
          if (room) {
            io.to(code).emit('room:updated', { room });
            if (newHostName) {
              const saved = await prisma.chatMessage.create({
                data: {
                  roomId: room.id,
                  senderName: 'MetroVault',
                  senderAvatar: '👑',
                  type: 'SYSTEM',
                  content: `Host privileges transferred to ${newHostName}.`,
                },
              });
              io.to(code).emit('chat:new', {
                message: {
                  id: saved.id,
                  roomId: saved.roomId,
                  senderId: saved.senderId,
                  senderName: saved.senderName,
                  senderAvatar: saved.senderAvatar,
                  type: saved.type,
                  content: saved.content,
                  createdAt: saved.createdAt.toISOString(),
                },
              });
            }
          }
        });
      } catch (err) {
        logger.warn('Disconnect cleanup warning', { err: String(err) });
      }
    });
  });

  return {
    getOnlineCount: () => io.engine.clientsCount,
    stopTimers: () => {
      isStopped = true;
      clearInterval(auctionTimer);
      for (const t of pendingBotTimers) {
        clearTimeout(t);
      }
      pendingBotTimers.clear();
    },
  };
}
