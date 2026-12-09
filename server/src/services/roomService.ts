import crypto from 'node:crypto';
import {
  BOARD_MAPS_BY_ID,
  DEFAULT_GAME_SETTINGS,
  GameSettings,
  GameSettingsSchema,
  PLAYER_AVATARS,
  PLAYER_TOKENS,
  PlayerState,
  RoomSummaryDTO,
} from '@metrovault/shared';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuthTokenPayload } from '../middleware/auth.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[crypto.randomInt(0, CODE_CHARS.length)];
  }
  return code;
}

function toPlayerState(p: {
  id: string;
  userId: string | null;
  guestId: string | null;
  name: string;
  avatar: string;
  token: string;
  tokenColor: string;
  isBot: boolean;
  isHost: boolean;
  isConnected: boolean;
  turnOrder: number;
  cash: number;
  position: number;
  inPrison: boolean;
  prisonTurns: number;
  releaseCards: number;
  isBankrupt: boolean;
}): PlayerState {
  return {
    id: p.id,
    userId: p.userId,
    guestId: p.guestId,
    name: p.name,
    avatar: p.avatar,
    token: p.token,
    tokenColor: p.tokenColor,
    isBot: p.isBot,
    isHost: p.isHost,
    isConnected: p.isConnected,
    cash: p.cash,
    position: p.position,
    inPrison: p.inPrison,
    prisonTurns: p.prisonTurns,
    releaseCards: p.releaseCards,
    isBankrupt: p.isBankrupt,
    doublesStreak: 0,
    turnOrder: p.turnOrder,
  };
}

export function mapRoomToSummary(room: {
  id: string;
  code: string;
  hostPlayerId: string;
  status: string;
  createdAt: Date;
  settings: {
    maxPlayers: number;
    isPrivate: boolean;
    allowBots: boolean;
    onlyLoggedIn: boolean;
    mapId: string;
    doubleRentFullSet: boolean;
    vacationCash: boolean;
    auctionEnabled: boolean;
    noRentInPrison: boolean;
    mortgageEnabled: boolean;
    evenBuild: boolean;
    startingCash: number;
    randomizeOrder: boolean;
  } | null;
  players: Array<{
    id: string;
    userId: string | null;
    guestId: string | null;
    name: string;
    avatar: string;
    token: string;
    tokenColor: string;
    isBot: boolean;
    isHost: boolean;
    isConnected: boolean;
    turnOrder: number;
    cash: number;
    position: number;
    inPrison: boolean;
    prisonTurns: number;
    releaseCards: number;
    isBankrupt: boolean;
  }>;
}): RoomSummaryDTO {
  const s = room.settings;
  return {
    id: room.id,
    code: room.code,
    hostPlayerId: room.hostPlayerId,
    status: room.status as RoomSummaryDTO['status'],
    settings: s
      ? {
          maxPlayers: s.maxPlayers,
          isPrivate: s.isPrivate,
          allowBots: s.allowBots,
          onlyLoggedIn: s.onlyLoggedIn,
          mapId: s.mapId,
          doubleRentFullSet: s.doubleRentFullSet,
          vacationCash: s.vacationCash,
          auctionEnabled: s.auctionEnabled,
          noRentInPrison: s.noRentInPrison,
          mortgageEnabled: s.mortgageEnabled,
          evenBuild: s.evenBuild,
          startingCash: s.startingCash,
          randomizeOrder: s.randomizeOrder,
        }
      : { ...DEFAULT_GAME_SETTINGS },
    players: room.players
      .slice()
      .sort((a, b) => a.turnOrder - b.turnOrder)
      .map(toPlayerState),
    createdAt: room.createdAt.toISOString(),
  };
}

export async function getRoomWithDetails(code: string) {
  return prisma.gameRoom.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      settings: true,
      players: { orderBy: { turnOrder: 'asc' } },
    },
  });
}

export async function getRoomSummaryByCode(code: string): Promise<RoomSummaryDTO> {
  const room = await getRoomWithDetails(code);
  if (!room) throw new AppError('Room not found', 404);
  return mapRoomToSummary(room);
}

export async function listPublicRooms(): Promise<RoomSummaryDTO[]> {
  const rooms = await prisma.gameRoom.findMany({
    where: {
      status: 'LOBBY',
      settings: { isPrivate: false },
    },
    include: {
      settings: true,
      players: { orderBy: { turnOrder: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
    take: 25,
  });

  return rooms.map(mapRoomToSummary);
}

export async function createRoom(
  auth: AuthTokenPayload,
  input: {
    playerName: string;
    avatar: string;
    token: string;
    tokenColor: string;
    settings?: Partial<GameSettings>;
  }
): Promise<{ room: RoomSummaryDTO; playerId: string }> {
  const mergedSettings = GameSettingsSchema.parse({
    ...DEFAULT_GAME_SETTINGS,
    ...(input.settings ?? {}),
  });

  if (mergedSettings.onlyLoggedIn && auth.isGuest) {
    throw new AppError('Only logged-in accounts can host a logged-in-only room', 403);
  }
  if (!BOARD_MAPS_BY_ID[mergedSettings.mapId]) {
    mergedSettings.mapId = 'classic-world';
  }

  let code = generateRoomCode();
  for (let i = 0; i < 6; i++) {
    const exists = await prisma.gameRoom.findUnique({ where: { code } });
    if (!exists) break;
    code = generateRoomCode();
  }

  const hostPlayerId = crypto.randomUUID();

  const created = await prisma.gameRoom.create({
    data: {
      code,
      hostUserId: auth.isGuest ? null : auth.sub,
      hostPlayerId,
      mapId: mergedSettings.mapId,
      status: 'LOBBY',
      settings: {
        create: mergedSettings,
      },
      players: {
        create: {
          id: hostPlayerId,
          userId: auth.isGuest ? null : auth.sub,
          guestId: auth.isGuest ? auth.sub : null,
          name: input.playerName.trim().slice(0, 24) || auth.displayName,
          avatar: input.avatar || auth.avatar,
          token: input.token || 'crown',
          tokenColor: input.tokenColor || '#8B70E8',
          isHost: true,
          isConnected: true,
          turnOrder: 0,
          cash: mergedSettings.startingCash,
        },
      },
    },
    include: {
      settings: true,
      players: { orderBy: { turnOrder: 'asc' } },
    },
  });

  await prisma.chatMessage.create({
    data: {
      roomId: created.id,
      senderName: 'MetroVault',
      senderAvatar: '🏛️',
      type: 'SYSTEM',
      content: `Room ${created.code} created. Invite friends with your room link!`,
    },
  });

  return { room: mapRoomToSummary(created), playerId: hostPlayerId };
}

export async function joinRoom(
  code: string,
  auth: AuthTokenPayload,
  input: {
    playerName: string;
    avatar: string;
    token: string;
    tokenColor: string;
  }
): Promise<{ room: RoomSummaryDTO; playerId: string }> {
  const room = await getRoomWithDetails(code);
  if (!room) throw new AppError('Room not found', 404);

  // Check if player already belongs to this room (reconnect or revisit)
  const existing = room.players.find(
    (p) =>
      (!auth.isGuest && p.userId === auth.sub) ||
      (auth.isGuest && p.guestId === auth.sub)
  );
  if (existing) {
    if (!existing.isConnected) {
      await prisma.roomPlayer.update({
        where: { id: existing.id },
        data: { isConnected: true },
      });
    }
    const updated = await getRoomWithDetails(code);
    return { room: mapRoomToSummary(updated!), playerId: existing.id };
  }

  if (room.settings?.onlyLoggedIn && auth.isGuest) {
    throw new AppError('This room only allows logged-in users (guests disabled)', 403);
  }
  if (room.status !== 'LOBBY') {
    throw new AppError('Match has already started', 409);
  }
  const maxPlayers = room.settings?.maxPlayers ?? 4;
  if (room.players.length >= maxPlayers) {
    throw new AppError('Room is full', 409);
  }

  // Ensure unique tokenColor if taken
  const usedColors = new Set(room.players.map((p) => p.tokenColor));
  let chosenColor = input.tokenColor;
  let chosenToken = input.token;
  if (usedColors.has(chosenColor)) {
    const fallback = PLAYER_TOKENS.find((t) => !usedColors.has(t.color));
    if (fallback) {
      chosenColor = fallback.color;
      chosenToken = fallback.id;
    }
  }

  const nextOrder =
    room.players.length > 0
      ? Math.max(...room.players.map((p) => p.turnOrder)) + 1
      : 0;

  const createdPlayer = await prisma.roomPlayer.create({
    data: {
      roomId: room.id,
      userId: auth.isGuest ? null : auth.sub,
      guestId: auth.isGuest ? auth.sub : null,
      name: input.playerName.trim().slice(0, 24) || auth.displayName,
      avatar: input.avatar || auth.avatar,
      token: chosenToken,
      tokenColor: chosenColor,
      isHost: false,
      isConnected: true,
      turnOrder: nextOrder,
      cash: room.settings?.startingCash ?? 1500,
    },
  });

  await prisma.chatMessage.create({
    data: {
      roomId: room.id,
      senderName: 'MetroVault',
      senderAvatar: '👋',
      type: 'SYSTEM',
      content: `${createdPlayer.name} joined the lobby.`,
    },
  });

  const updated = await getRoomWithDetails(code);
  return { room: mapRoomToSummary(updated!), playerId: createdPlayer.id };
}

export async function updateRoomSettings(
  code: string,
  auth: AuthTokenPayload,
  newSettings: GameSettings
): Promise<RoomSummaryDTO> {
  const room = await getRoomWithDetails(code);
  if (!room) throw new AppError('Room not found', 404);
  if (room.status !== 'LOBBY') {
    throw new AppError('Cannot change settings after the game has started', 400);
  }

  const actor = findPlayerForAuth(room.players, auth);
  if (!actor || !actor.isHost) {
    throw new AppError('Only the room host can change settings', 403);
  }

  const validated = GameSettingsSchema.parse(newSettings);
  if (!BOARD_MAPS_BY_ID[validated.mapId]) {
    throw new AppError('Selected board map does not exist', 400);
  }
  if (validated.maxPlayers < room.players.length) {
    throw new AppError(
      `Cannot set max players below current player count (${room.players.length})`,
      400
    );
  }

  await prisma.$transaction([
    prisma.gameSettings.update({
      where: { roomId: room.id },
      data: validated,
    }),
    prisma.gameRoom.update({
      where: { id: room.id },
      data: { mapId: validated.mapId },
    }),
  ]);

  const updated = await getRoomWithDetails(code);
  return mapRoomToSummary(updated!);
}

export async function addBotToRoom(
  code: string,
  auth: AuthTokenPayload
): Promise<RoomSummaryDTO> {
  const room = await getRoomWithDetails(code);
  if (!room) throw new AppError('Room not found', 404);
  if (room.status !== 'LOBBY') throw new AppError('Game already started', 400);

  const actor = findPlayerForAuth(room.players, auth);
  if (!actor || !actor.isHost) throw new AppError('Only the host can add bots', 403);
  if (!room.settings?.allowBots) throw new AppError('Bots are disabled in room settings', 400);
  if (room.players.length >= room.settings.maxPlayers) {
    throw new AppError('Room is full', 400);
  }

  const botIndex = room.players.filter((p) => p.isBot).length + 1;
  const usedColors = new Set(room.players.map((p) => p.tokenColor));
  const tokenOpt =
    PLAYER_TOKENS.find((t) => !usedColors.has(t.color)) ??
    PLAYER_TOKENS[botIndex % PLAYER_TOKENS.length];
  const avatar = PLAYER_AVATARS[(botIndex + 4) % PLAYER_AVATARS.length];
  const nextOrder = Math.max(...room.players.map((p) => p.turnOrder), 0) + 1;

  await prisma.roomPlayer.create({
    data: {
      roomId: room.id,
      name: `Bot ${tokenOpt.name}`,
      avatar,
      token: tokenOpt.id,
      tokenColor: tokenOpt.color,
      isBot: true,
      isHost: false,
      isConnected: true,
      turnOrder: nextOrder,
      cash: room.settings.startingCash,
    },
  });

  const updated = await getRoomWithDetails(code);
  return mapRoomToSummary(updated!);
}

export async function removeBotFromRoom(
  code: string,
  auth: AuthTokenPayload,
  botPlayerId: string
): Promise<RoomSummaryDTO> {
  const room = await getRoomWithDetails(code);
  if (!room) throw new AppError('Room not found', 404);
  if (room.status !== 'LOBBY') throw new AppError('Game already started', 400);

  const actor = findPlayerForAuth(room.players, auth);
  if (!actor || !actor.isHost) throw new AppError('Only the host can remove bots', 403);

  const target = room.players.find((p) => p.id === botPlayerId && p.isBot);
  if (!target) throw new AppError('Bot player not found', 404);

  await prisma.roomPlayer.delete({ where: { id: target.id } });
  const updated = await getRoomWithDetails(code);
  return mapRoomToSummary(updated!);
}

export async function leaveLobbyRoom(
  code: string,
  auth: AuthTokenPayload
): Promise<{ room: RoomSummaryDTO | null; leftPlayerName?: string }> {
  const room = await getRoomWithDetails(code);
  if (!room) return { room: null };
  const actor = findPlayerForAuth(room.players, auth);
  if (!actor) return { room: mapRoomToSummary(room) };

  if (room.status === 'LOBBY') {
    await prisma.roomPlayer.delete({ where: { id: actor.id } });
    const remaining = room.players.filter((p) => p.id !== actor.id && !p.isBot);
    if (remaining.length === 0) {
      await prisma.gameRoom.delete({ where: { id: room.id } });
      return { room: null, leftPlayerName: actor.name };
    }
    if (actor.isHost && remaining[0]) {
      await prisma.$transaction([
        prisma.roomPlayer.update({
          where: { id: remaining[0].id },
          data: { isHost: true },
        }),
        prisma.gameRoom.update({
          where: { id: room.id },
          data: { hostPlayerId: remaining[0].id, hostUserId: remaining[0].userId },
        }),
      ]);
    }
  } else {
    await prisma.roomPlayer.update({
      where: { id: actor.id },
      data: { isConnected: false },
    });
  }

  const updated = await getRoomWithDetails(code);
  return {
    room: updated ? mapRoomToSummary(updated) : null,
    leftPlayerName: actor.name,
  };
}

export async function setPlayerConnectionAndTransferHost(
  code: string,
  playerId: string,
  isConnected: boolean
): Promise<{ room: RoomSummaryDTO | null; newHostName?: string }> {
  const room = await getRoomWithDetails(code);
  if (!room) return { room: null };

  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { room: mapRoomToSummary(room) };

  await prisma.roomPlayer.update({
    where: { id: player.id },
    data: { isConnected },
  });

  let newHostName: string | undefined;
  if (!isConnected && player.isHost) {
    const replacement = room.players.find(
      (p) => p.id !== player.id && !p.isBot && p.isConnected && !p.isBankrupt
    );
    if (replacement) {
      await prisma.$transaction([
        prisma.roomPlayer.update({
          where: { id: player.id },
          data: { isHost: false },
        }),
        prisma.roomPlayer.update({
          where: { id: replacement.id },
          data: { isHost: true },
        }),
        prisma.gameRoom.update({
          where: { id: room.id },
          data: { hostPlayerId: replacement.id, hostUserId: replacement.userId },
        }),
      ]);
      newHostName = replacement.name;
    }
  }

  const updated = await getRoomWithDetails(code);
  return { room: updated ? mapRoomToSummary(updated) : null, newHostName };
}

export function findPlayerForAuth<
  T extends { userId?: string | null; guestId?: string | null }
>(players: T[], auth: AuthTokenPayload): T | undefined {
  return players.find(
    (p) =>
      (!auth.isGuest && p.userId === auth.sub) ||
      (auth.isGuest && p.guestId === auth.sub)
  );
}
