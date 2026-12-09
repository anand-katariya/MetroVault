import { Prisma } from '@prisma/client';
import {
  buyProperty,
  buildHouseOrHotel,
  computeBotDecision,
  createInitialGameState,
  declareBankruptcy,
  declineProperty,
  endTurn,
  EngineResult,
  GameSettings,
  GameState,
  mortgageProperty,
  passAuction,
  payPrisonBail,
  placeBid,
  proposeTrade,
  resolveExpiredAuction,
  respondTrade,
  rollDice,
  RoomSummaryDTO,
  sellHouseOrHotel,
  settlePendingDebt,
  TradeOfferItems,
  unmortgageProperty,
  usePrisonReleaseCard,
} from '@metrovault/shared';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuthTokenPayload } from '../middleware/auth.js';
import {
  findPlayerForAuth,
  getRoomWithDetails,
  mapRoomToSummary,
} from './roomService.js';

export type GameActionInput =
  | { type: 'ROLL_DICE'; actionId?: string }
  | { type: 'BUY_PROPERTY'; actionId?: string }
  | { type: 'DECLINE_PROPERTY'; actionId?: string }
  | { type: 'END_TURN'; actionId?: string }
  | { type: 'PAY_BAIL'; actionId?: string }
  | { type: 'USE_RELEASE_CARD'; actionId?: string }
  | { type: 'SETTLE_DEBT'; actionId?: string }
  | { type: 'DECLARE_BANKRUPTCY'; actionId?: string }
  | { type: 'BUILD'; spaceIndex: number; actionId?: string }
  | { type: 'SELL_BUILDING'; spaceIndex: number; actionId?: string }
  | { type: 'MORTGAGE'; spaceIndex: number; actionId?: string }
  | { type: 'UNMORTGAGE'; spaceIndex: number; actionId?: string }
  | { type: 'AUCTION_BID'; amount: number; actionId?: string }
  | { type: 'AUCTION_PASS'; actionId?: string }
  | {
      type: 'TRADE_PROPOSE';
      toPlayerId: string;
      offer: TradeOfferItems;
      request: TradeOfferItems;
      actionId?: string;
    }
  | {
      type: 'TRADE_RESPOND';
      tradeId: string;
      action: 'ACCEPT' | 'REJECT' | 'COUNTER' | 'CANCEL';
      counterOffer?: { offer: TradeOfferItems; request: TradeOfferItems };
      actionId?: string;
    };

async function persistGameMutation(
  roomId: string,
  prevState: GameState | null,
  nextState: GameState,
  events: EngineResult['events'],
  actionId?: string
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.gameState.upsert({
      where: { roomId },
      update: {
        phase: nextState.phase,
        round: nextState.round,
        currentTurnIdx: nextState.currentTurnIndex,
        vacationPool: nextState.vacationPool,
        version: nextState.version,
        snapshotJson: nextState as unknown as Prisma.InputJsonValue,
      },
      create: {
        roomId,
        phase: nextState.phase,
        round: nextState.round,
        currentTurnIdx: nextState.currentTurnIndex,
        vacationPool: nextState.vacationPool,
        version: nextState.version,
        snapshotJson: nextState as unknown as Prisma.InputJsonValue,
      },
    });

    // Sync RoomPlayer columns for durability/inspection
    for (const p of Object.values(nextState.players)) {
      await tx.roomPlayer.update({
        where: { id: p.id },
        data: {
          cash: p.cash,
          position: p.position,
          inPrison: p.inPrison,
          prisonTurns: p.prisonTurns,
          releaseCards: p.releaseCards,
          isBankrupt: p.isBankrupt,
          turnOrder: p.turnOrder,
        },
      });
    }

    // Sync PlayerProperty ownership
    const prevIndices = new Set(Object.keys(prevState?.properties ?? {}).map(Number));
    const nextIndices = new Set(Object.keys(nextState.properties).map(Number));

    for (const idx of prevIndices) {
      if (!nextIndices.has(idx)) {
        await tx.playerProperty.deleteMany({
          where: { roomId, spaceIndex: idx },
        });
      }
    }

    for (const owned of Object.values(nextState.properties)) {
      await tx.playerProperty.upsert({
        where: {
          roomId_spaceIndex: { roomId, spaceIndex: owned.spaceIndex },
        },
        update: {
          playerId: owned.ownerId,
          houses: owned.houses,
          isMortgaged: owned.isMortgaged,
        },
        create: {
          roomId,
          playerId: owned.ownerId,
          spaceIndex: owned.spaceIndex,
          houses: owned.houses,
          isMortgaged: owned.isMortgaged,
        },
      });
    }

    // Record audit events / transactions
    for (const ev of events) {
      if (ev.amount && ev.amount > 0) {
        await tx.gameTransaction
          .create({
            data: {
              roomId,
              actionId: actionId ? `${actionId}:${ev.type}` : null,
              fromPlayerId: ev.playerId ?? null,
              amount: ev.amount,
              type: ev.type,
              description: ev.message,
            },
          })
          .catch(() => {});
      }

      if (
        ['PROPERTY_BOUGHT', 'RENT', 'AUCTION_WON', 'TRADE_ACCEPTED', 'BANKRUPTCY', 'VICTORY', 'PRISON'].includes(
          ev.type
        )
      ) {
        await tx.chatMessage.create({
          data: {
            roomId,
            senderName: 'Game Engine',
            senderAvatar: ev.type.startsWith('TRADE') ? '🤝' : '🎲',
            type: ev.type.startsWith('TRADE') ? 'TRADE' : 'GAME',
            content: ev.message,
          },
        });
      }
    }

    if (nextState.phase === 'GAME_OVER') {
      await tx.gameRoom.update({
        where: { id: roomId },
        data: { status: 'FINISHED' },
      });
      const winner = nextState.winnerId ? nextState.players[nextState.winnerId] : null;
      const durationSec =
        nextState.startedAt && nextState.endedAt
          ? Math.max(1, Math.round((nextState.endedAt - nextState.startedAt) / 1000))
          : 0;

      await tx.gameHistory.upsert({
        where: { roomId },
        update: {
          winnerUserId: winner?.userId ?? null,
          winnerPlayerId: winner?.id ?? null,
          winnerName: winner?.name ?? 'Draw',
          mapId: nextState.mapId,
          durationSec,
          rankingsJson: nextState.rankings as unknown as Prisma.InputJsonValue,
        },
        create: {
          roomId,
          winnerUserId: winner?.userId ?? null,
          winnerPlayerId: winner?.id ?? null,
          winnerName: winner?.name ?? 'Draw',
          mapId: nextState.mapId,
          durationSec,
          rankingsJson: nextState.rankings as unknown as Prisma.InputJsonValue,
        },
      });
    }
  });
}

export async function startGameForRoom(
  code: string,
  auth: AuthTokenPayload
): Promise<{ room: RoomSummaryDTO; gameState: GameState }> {
  const room = await getRoomWithDetails(code);
  if (!room) throw new AppError('Room not found', 404);
  if (room.status !== 'LOBBY') throw new AppError('Game has already started', 400);

  const actor = findPlayerForAuth(room.players, auth);
  if (!actor || !actor.isHost) {
    throw new AppError('Only the host can start the match', 403);
  }
  if (room.players.length < 2) {
    throw new AppError('At least 2 players are required to start', 400);
  }

  const summary = mapRoomToSummary(room);
  const initialState = createInitialGameState(
    room.id,
    room.code,
    summary.players,
    summary.settings
  );

  await prisma.gameRoom.update({
    where: { id: room.id },
    data: { status: 'IN_GAME' },
  });

  await persistGameMutation(room.id, null, initialState, [
    {
      type: 'GAME_STARTED',
      message: `Match started on ${summary.settings.mapId} with ${summary.players.length} players!`,
    },
  ]);

  const updated = await getRoomWithDetails(code);
  return { room: mapRoomToSummary(updated!), gameState: initialState };
}

export async function getGameStateForRoom(
  code: string
): Promise<{ room: RoomSummaryDTO; gameState: GameState } | null> {
  const room = await prisma.gameRoom.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      settings: true,
      players: { orderBy: { turnOrder: 'asc' } },
      gameState: true,
    },
  });
  if (!room || !room.gameState) return null;
  return {
    room: mapRoomToSummary(room),
    gameState: room.gameState.snapshotJson as unknown as GameState,
  };
}

function runEngineAction(
  currentState: GameState,
  settings: GameSettings,
  playerId: string,
  input: GameActionInput
): EngineResult {
  switch (input.type) {
    case 'ROLL_DICE':
      return rollDice(currentState, settings, playerId, input.actionId);
    case 'BUY_PROPERTY':
      return buyProperty(currentState, settings, playerId, input.actionId);
    case 'DECLINE_PROPERTY':
      return declineProperty(currentState, settings, playerId, input.actionId);
    case 'END_TURN':
      return endTurn(currentState, settings, playerId, input.actionId);
    case 'PAY_BAIL':
      return payPrisonBail(currentState, settings, playerId, input.actionId);
    case 'USE_RELEASE_CARD':
      return usePrisonReleaseCard(currentState, settings, playerId, input.actionId);
    case 'SETTLE_DEBT':
      return settlePendingDebt(currentState, settings, playerId, input.actionId);
    case 'DECLARE_BANKRUPTCY':
      return declareBankruptcy(currentState, settings, playerId, input.actionId);
    case 'BUILD':
      return buildHouseOrHotel(currentState, settings, playerId, input.spaceIndex, input.actionId);
    case 'SELL_BUILDING':
      return sellHouseOrHotel(currentState, settings, playerId, input.spaceIndex, input.actionId);
    case 'MORTGAGE':
      return mortgageProperty(currentState, settings, playerId, input.spaceIndex, input.actionId);
    case 'UNMORTGAGE':
      return unmortgageProperty(currentState, settings, playerId, input.spaceIndex, input.actionId);
    case 'AUCTION_BID':
      return placeBid(currentState, settings, playerId, input.amount, input.actionId);
    case 'AUCTION_PASS':
      return passAuction(currentState, settings, playerId, input.actionId);
    case 'TRADE_PROPOSE':
      return proposeTrade(
        currentState,
        settings,
        playerId,
        input.toPlayerId,
        input.offer,
        input.request,
        input.actionId
      );
    case 'TRADE_RESPOND':
      return respondTrade(
        currentState,
        settings,
        playerId,
        input.tradeId,
        input.action,
        input.counterOffer,
        input.actionId
      );
  }
}

export async function executePlayerGameAction(
  code: string,
  auth: AuthTokenPayload,
  input: GameActionInput
): Promise<{
  room: RoomSummaryDTO;
  gameState: GameState;
  events: EngineResult['events'];
  ignored?: boolean;
}> {
  const loaded = await getGameStateForRoom(code);
  if (!loaded) throw new AppError('Game has not started yet', 400);

  const actor = findPlayerForAuth(loaded.room.players, auth);
  if (!actor) throw new AppError('You are not a player in this room', 403);

  const result = runEngineAction(
    loaded.gameState,
    loaded.room.settings,
    actor.id,
    input
  );

  if (result.ignored) {
    return {
      room: loaded.room,
      gameState: loaded.gameState,
      events: [],
      ignored: true,
    };
  }
  if (result.error) {
    throw new AppError(result.error, 400);
  }

  await persistGameMutation(
    loaded.room.id,
    loaded.gameState,
    result.state,
    result.events,
    input.actionId
  );

  const updated = await getRoomWithDetails(code);
  return {
    room: mapRoomToSummary(updated!),
    gameState: result.state,
    events: result.events,
  };
}

export async function stepBotActionIfApplicable(
  code: string
): Promise<{
  room: RoomSummaryDTO;
  gameState: GameState;
  events: EngineResult['events'];
} | null> {
  const loaded = await getGameStateForRoom(code);
  if (!loaded) return null;
  if (loaded.gameState.phase === 'GAME_OVER') return null;

  const botDecision = computeBotDecision(loaded.gameState, loaded.room.settings);
  if (!botDecision) return null;

  let playerId = loaded.gameState.playerOrder[loaded.gameState.currentTurnIndex];
  let actionInput: GameActionInput;

  switch (botDecision.type) {
    case 'AUCTION_BID':
      playerId = botDecision.playerId;
      actionInput = { type: 'AUCTION_BID', amount: botDecision.amount };
      break;
    case 'AUCTION_PASS':
      playerId = botDecision.playerId;
      actionInput = { type: 'AUCTION_PASS' };
      break;
    case 'ROLL_DICE':
      actionInput = { type: 'ROLL_DICE' };
      break;
    case 'PAY_BAIL':
      actionInput = { type: 'PAY_BAIL' };
      break;
    case 'USE_RELEASE_CARD':
      actionInput = { type: 'USE_RELEASE_CARD' };
      break;
    case 'BUY_PROPERTY':
      actionInput = { type: 'BUY_PROPERTY' };
      break;
    case 'DECLINE_PROPERTY':
      actionInput = { type: 'DECLINE_PROPERTY' };
      break;
    case 'BUILD':
      actionInput = { type: 'BUILD', spaceIndex: botDecision.spaceIndex };
      break;
    case 'SELL_BUILDING':
      actionInput = { type: 'SELL_BUILDING', spaceIndex: botDecision.spaceIndex };
      break;
    case 'MORTGAGE':
      actionInput = { type: 'MORTGAGE', spaceIndex: botDecision.spaceIndex };
      break;
    case 'SETTLE_DEBT':
      actionInput = { type: 'SETTLE_DEBT' };
      break;
    case 'DECLARE_BANKRUPTCY':
      actionInput = { type: 'DECLARE_BANKRUPTCY' };
      break;
    case 'END_TURN':
      actionInput = { type: 'END_TURN' };
      break;
  }

  const result = runEngineAction(
    loaded.gameState,
    loaded.room.settings,
    playerId,
    actionInput
  );
  if (result.error) return null;

  await persistGameMutation(
    loaded.room.id,
    loaded.gameState,
    result.state,
    result.events
  );
  const updated = await getRoomWithDetails(code);
  return {
    room: mapRoomToSummary(updated!),
    gameState: result.state,
    events: result.events,
  };
}

export async function checkExpiredAuctionForRoom(
  code: string
): Promise<{ room: RoomSummaryDTO; gameState: GameState } | null> {
  const loaded = await getGameStateForRoom(code);
  if (!loaded) return null;
  if (loaded.gameState.phase !== 'AUCTION' || !loaded.gameState.activeAuction) return null;

  const res = resolveExpiredAuction(loaded.gameState, loaded.room.settings, Date.now());
  if (res.state === loaded.gameState) return null;

  await persistGameMutation(loaded.room.id, loaded.gameState, res.state, res.events);
  const updated = await getRoomWithDetails(code);
  return { room: mapRoomToSummary(updated!), gameState: res.state };
}

export async function playAgainInRoom(
  code: string,
  auth: AuthTokenPayload
): Promise<{ room: RoomSummaryDTO; gameState: GameState }> {
  const room = await getRoomWithDetails(code);
  if (!room) throw new AppError('Room not found', 404);
  const actor = findPlayerForAuth(room.players, auth);
  if (!actor || !actor.isHost) throw new AppError('Only host can restart match', 403);

  const summary = mapRoomToSummary(room);
  const freshState = createInitialGameState(
    room.id,
    room.code,
    summary.players,
    summary.settings
  );

  await prisma.$transaction([
    prisma.gameRoom.update({ where: { id: room.id }, data: { status: 'IN_GAME' } }),
    prisma.playerProperty.deleteMany({ where: { roomId: room.id } }),
  ]);

  await persistGameMutation(room.id, null, freshState, [
    { type: 'GAME_STARTED', message: 'Rematch started!' },
  ]);

  const updated = await getRoomWithDetails(code);
  return { room: mapRoomToSummary(updated!), gameState: freshState };
}

export async function returnRoomToLobby(
  code: string,
  auth: AuthTokenPayload
): Promise<RoomSummaryDTO> {
  const room = await getRoomWithDetails(code);
  if (!room) throw new AppError('Room not found', 404);
  const actor = findPlayerForAuth(room.players, auth);
  if (!actor || !actor.isHost) {
    return mapRoomToSummary(room);
  }

  await prisma.$transaction([
    prisma.gameRoom.update({ where: { id: room.id }, data: { status: 'LOBBY' } }),
    prisma.gameState.deleteMany({ where: { roomId: room.id } }),
    prisma.playerProperty.deleteMany({ where: { roomId: room.id } }),
    prisma.roomPlayer.updateMany({
      where: { roomId: room.id },
      data: {
        cash: room.settings?.startingCash ?? 1500,
        position: 0,
        inPrison: false,
        prisonTurns: 0,
        releaseCards: 0,
        isBankrupt: false,
      },
    }),
  ]);

  const updated = await getRoomWithDetails(code);
  return mapRoomToSummary(updated!);
}
