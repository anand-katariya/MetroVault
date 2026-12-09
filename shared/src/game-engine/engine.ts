import {
  AuctionState,
  BoardMapConfig,
  DiceRollResult,
  GameCard,
  GameSettings,
  GameState,
  PlayerState,
  TradeOfferItems,
  TradeState,
} from '../types/index.js';
import {
  AUCTION_DURATION_MS,
  MAX_PRISON_TURNS,
  PRISON_BAIL_AMOUNT,
  START_PASS_BONUS,
} from '../constants/game.js';
import { ALL_CARDS, SURPRISE_CARDS, TREASURE_CARDS } from '../constants/cards.js';
import { getBoardMap } from '../constants/maps.js';
import {
  appendLog,
  buildRankings,
  calculateMaxLiquidationCash,
  calculateRent,
  canBuildOnSpace,
  canSellBuildingOnSpace,
  cloneState,
  getActivePlayers,
  getCurrentPlayer,
  getSpacesInColorGroup,
  recordActionId,
} from './helpers.js';

export interface EngineResult {
  state: GameState;
  error?: string;
  ignored?: boolean;
  events: Array<{
    type: string;
    message: string;
    playerId?: string;
    amount?: number;
    spaceIndex?: number;
  }>;
}

export interface RandomProvider {
  rollDie: () => number;
  shuffle: <T>(items: T[]) => T[];
}

export const defaultRandomProvider: RandomProvider = {
  rollDie: () => Math.floor(Math.random() * 6) + 1,
  shuffle: <T>(items: T[]): T[] => {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },
};

function fail(state: GameState, error: string): EngineResult {
  return { state, error, events: [] };
}

function checkDuplicateAction(state: GameState, actionId?: string): EngineResult | null {
  if (actionId && state.processedActionIds.includes(actionId)) {
    return { state, ignored: true, error: 'Duplicate action ignored', events: [] };
  }
  return null;
}

function finalizeMutation(state: GameState, map: BoardMapConfig, actionId?: string): void {
  recordActionId(state, actionId);
  state.rankings = buildRankings(state, map);
  state.version += 1;
}

export function createInitialGameState(
  roomId: string,
  roomCode: string,
  players: PlayerState[],
  settings: GameSettings,
  rng: RandomProvider = defaultRandomProvider
): GameState {
  const map = getBoardMap(settings.mapId);
  const orderedPlayers = settings.randomizeOrder
    ? rng.shuffle(players)
    : [...players].sort((a, b) => a.turnOrder - b.turnOrder);

  const playerRecord: Record<string, PlayerState> = {};
  const playerOrder: string[] = [];

  orderedPlayers.forEach((p, idx) => {
    playerOrder.push(p.id);
    playerRecord[p.id] = {
      ...p,
      cash: settings.startingCash,
      position: 0,
      inPrison: false,
      prisonTurns: 0,
      releaseCards: 0,
      isBankrupt: false,
      doublesStreak: 0,
      turnOrder: idx,
    };
  });

  const treasureOrder = rng.shuffle(TREASURE_CARDS.map((c) => c.id));
  const surpriseOrder = rng.shuffle(SURPRISE_CARDS.map((c) => c.id));

  const state: GameState = {
    roomId,
    roomCode,
    mapId: map.id,
    phase: 'STARTING',
    round: 1,
    currentTurnIndex: 0,
    playerOrder,
    players: playerRecord,
    properties: {},
    vacationPool: 0,
    lastDice: null,
    hasRolledThisTurn: false,
    pendingPurchaseSpaceIndex: null,
    pendingDebt: null,
    activeAuction: null,
    activeTrades: [],
    lastDrawnCard: null,
    treasureDeckOrder: treasureOrder,
    surpriseDeckOrder: surpriseOrder,
    treasureDeckCursor: 0,
    surpriseDeckCursor: 0,
    logs: [],
    winnerId: null,
    rankings: [],
    startedAt: Date.now(),
    endedAt: null,
    processedActionIds: [],
    version: 1,
  };

  appendLog(
    state,
    'SYSTEM',
    `Game started on ${map.name} with ${playerOrder.length} players. Starting cash: $${settings.startingCash}.`
  );

  // Explicit state machine transition: STARTING -> ROLLING_DICE
  state.phase = 'ROLLING_DICE';
  const firstPlayer = getCurrentPlayer(state);
  if (firstPlayer) {
    appendLog(state, 'SYSTEM', `${firstPlayer.name}'s turn begins.`, firstPlayer.id);
  }
  state.rankings = buildRankings(state, map);
  return state;
}

function sendPlayerToPrison(state: GameState, map: BoardMapConfig, playerId: string, reason: string): void {
  const player = state.players[playerId];
  if (!player) return;
  const prisonIndex = map.spaces.findIndex((s) => s.type === 'PRISON');
  player.position = prisonIndex >= 0 ? prisonIndex : 10;
  player.inPrison = true;
  player.prisonTurns = 0;
  player.doublesStreak = 0;
  appendLog(state, 'PRISON', `${player.name} was sent to Prison (${reason}).`, player.id);
}

function performBankruptcy(
  state: GameState,
  map: BoardMapConfig,
  playerId: string,
  creditorId: string | null,
  reason: string,
  events: EngineResult['events']
): void {
  const player = state.players[playerId];
  if (!player || player.isBankrupt) return;

  const alreadyBankruptCount = Object.values(state.players).filter((p) => p.isBankrupt).length;
  player.isBankrupt = true;
  player.bankruptOrder = alreadyBankruptCount + 1;

  // Liquidate buildings at 50% first so cash transfers cleanly
  let liquidatedCash = Math.max(0, player.cash);
  for (const owned of Object.values(state.properties)) {
    if (owned.ownerId !== playerId) continue;
    const space = map.spaces[owned.spaceIndex];
    if (space?.property && owned.houses > 0) {
      const buildCost =
        owned.houses === 5
          ? 4 * space.property.houseCost + space.property.hotelCost
          : owned.houses * space.property.houseCost;
      liquidatedCash += Math.floor(buildCost * 0.5);
      owned.houses = 0;
    }
    if (creditorId && state.players[creditorId] && !state.players[creditorId].isBankrupt) {
      owned.ownerId = creditorId;
    } else {
      delete state.properties[owned.spaceIndex];
    }
  }

  if (creditorId && state.players[creditorId] && !state.players[creditorId].isBankrupt) {
    state.players[creditorId].cash += liquidatedCash;
  }
  player.cash = 0;
  state.pendingDebt = null;
  state.pendingPurchaseSpaceIndex = null;

  // Cancel any open trades involving bankrupt player
  state.activeTrades = state.activeTrades.map((t) =>
    t.fromPlayerId === playerId || t.toPlayerId === playerId
      ? { ...t, status: 'CANCELLED', updatedAt: Date.now() }
      : t
  );

  const msg = `${player.name} declared bankruptcy (${reason})!`;
  appendLog(state, 'BANKRUPTCY', msg, playerId);
  events.push({ type: 'BANKRUPTCY', message: msg, playerId });

  const active = getActivePlayers(state);
  if (active.length <= 1) {
    const winner = active[0] ?? null;
    state.winnerId = winner?.id ?? null;
    state.phase = 'GAME_OVER';
    state.endedAt = Date.now();
    if (winner) {
      const winMsg = `${winner.name} wins MetroVault!`;
      appendLog(state, 'VICTORY', winMsg, winner.id);
      events.push({ type: 'VICTORY', message: winMsg, playerId: winner.id });
    }
  } else {
    state.phase = 'END_OF_TURN';
  }
}

function chargePlayer(
  state: GameState,
  map: BoardMapConfig,
  settings: GameSettings,
  playerId: string,
  amount: number,
  creditorId: string | null,
  reason: string,
  goesToVacationPool: boolean,
  events: EngineResult['events']
): boolean {
  const player = state.players[playerId];
  if (!player || amount <= 0) return true;

  if (player.cash >= amount) {
    player.cash -= amount;
    if (creditorId && state.players[creditorId] && !state.players[creditorId].isBankrupt) {
      state.players[creditorId].cash += amount;
    } else if (goesToVacationPool && settings.vacationCash) {
      state.vacationPool += amount;
    }
    return true;
  }

  const maxCash = calculateMaxLiquidationCash(state, map, settings, playerId);
  if (maxCash < amount) {
    performBankruptcy(state, map, playerId, creditorId, reason, events);
    return false;
  }

  state.pendingDebt = {
    playerId,
    creditorId,
    amount,
    reason,
    goesToVacationPool,
  };
  state.phase = 'MANAGING_PROPERTIES';
  const msg = `${player.name} owes $${amount} (${reason}). Sell buildings or mortgage properties to settle.`;
  appendLog(state, 'SYSTEM', msg, playerId);
  events.push({ type: 'DEBT_PENDING', message: msg, playerId, amount });
  return false;
}

function drawCard(
  state: GameState,
  deck: 'TREASURE' | 'SURPRISE'
): GameCard {
  if (deck === 'TREASURE') {
    const id = state.treasureDeckOrder[state.treasureDeckCursor % state.treasureDeckOrder.length];
    state.treasureDeckCursor += 1;
    return ALL_CARDS.find((c) => c.id === id) ?? TREASURE_CARDS[0];
  }
  const id = state.surpriseDeckOrder[state.surpriseDeckCursor % state.surpriseDeckOrder.length];
  state.surpriseDeckCursor += 1;
  return ALL_CARDS.find((c) => c.id === id) ?? SURPRISE_CARDS[0];
}

function resolveLanding(
  state: GameState,
  map: BoardMapConfig,
  settings: GameSettings,
  playerId: string,
  diceTotal: number,
  events: EngineResult['events']
): void {
  const player = state.players[playerId];
  if (!player || player.isBankrupt) return;

  state.phase = 'RESOLVING_LANDING';
  const space = map.spaces[player.position];
  if (!space) {
    state.phase = 'MANAGING_PROPERTIES';
    return;
  }

  switch (space.type) {
    case 'START': {
      state.phase = 'MANAGING_PROPERTIES';
      break;
    }
    case 'PRISON': {
      appendLog(state, 'SYSTEM', `${player.name} is just visiting Prison.`, playerId);
      state.phase = 'MANAGING_PROPERTIES';
      break;
    }
    case 'GO_TO_PRISON': {
      sendPlayerToPrison(state, map, playerId, 'Landed on Go to Prison');
      events.push({
        type: 'PRISON',
        message: `${player.name} landed on Go to Prison!`,
        playerId,
        spaceIndex: space.index,
      });
      state.phase = 'END_OF_TURN';
      break;
    }
    case 'VACATION': {
      if (settings.vacationCash && state.vacationPool > 0) {
        const prize = state.vacationPool;
        player.cash += prize;
        state.vacationPool = 0;
        const msg = `${player.name} collected $${prize} from the Vacation pool!`;
        appendLog(state, 'SYSTEM', msg, playerId);
        events.push({ type: 'VACATION', message: msg, playerId, amount: prize });
      } else {
        appendLog(state, 'SYSTEM', `${player.name} is relaxing on Vacation.`, playerId);
      }
      state.phase = 'MANAGING_PROPERTIES';
      break;
    }
    case 'TAX': {
      const amount = space.taxAmount ?? 100;
      const paid = chargePlayer(
        state,
        map,
        settings,
        playerId,
        amount,
        null,
        space.name,
        true,
        events
      );
      if (paid) {
        const msg = `${player.name} paid $${amount} for ${space.name}.`;
        appendLog(state, 'SYSTEM', msg, playerId);
        events.push({ type: 'TAX', message: msg, playerId, amount });
        state.phase = 'MANAGING_PROPERTIES';
      }
      break;
    }
    case 'SPECIAL_EVENT': {
      const bonus = space.specialAmount ?? 100;
      player.cash += bonus;
      const msg = `${player.name} triggered ${space.name} and received $${bonus}!`;
      appendLog(state, 'SYSTEM', msg, playerId);
      events.push({ type: 'SPECIAL_EVENT', message: msg, playerId, amount: bonus });
      state.phase = 'MANAGING_PROPERTIES';
      break;
    }
    case 'TREASURE':
    case 'SURPRISE': {
      const card = drawCard(state, space.type);
      state.lastDrawnCard = { card, playerId, timestamp: Date.now() };
      const drawMsg = `${player.name} drew ${space.type}: "${card.title}"`;
      appendLog(state, 'CARD', drawMsg, playerId);
      events.push({ type: 'CARD', message: drawMsg, playerId });
      applyCardEffect(state, map, settings, playerId, card, diceTotal, events);
      break;
    }
    case 'PROPERTY':
    case 'AIRPORT':
    case 'UTILITY': {
      const owned = state.properties[space.index];
      if (!owned) {
        state.pendingPurchaseSpaceIndex = space.index;
        state.phase = 'BUYING_PROPERTY';
      } else if (owned.ownerId === playerId) {
        appendLog(state, 'PROPERTY', `${player.name} landed on their own property ${space.name}.`, playerId);
        state.phase = 'MANAGING_PROPERTIES';
      } else {
        const rent = calculateRent(state, map, settings, space.index, diceTotal);
        const owner = state.players[owned.ownerId];
        if (rent <= 0) {
          const reason = owned.isMortgaged
            ? 'property is mortgaged'
            : 'owner is in Prison';
          appendLog(
            state,
            'RENT',
            `${player.name} landed on ${space.name} ($0 rent — ${reason}).`,
            playerId
          );
          state.phase = 'MANAGING_PROPERTIES';
        } else {
          const paid = chargePlayer(
            state,
            map,
            settings,
            playerId,
            rent,
            owned.ownerId,
            `Rent at ${space.name}`,
            false,
            events
          );
          if (paid) {
            const msg = `${player.name} paid $${rent} rent to ${owner?.name ?? 'Owner'} for ${space.name}.`;
            appendLog(state, 'RENT', msg, playerId);
            events.push({ type: 'RENT', message: msg, playerId, amount: rent, spaceIndex: space.index });
            state.phase = 'MANAGING_PROPERTIES';
          }
        }
      }
      break;
    }
  }
}

function applyCardEffect(
  state: GameState,
  map: BoardMapConfig,
  settings: GameSettings,
  playerId: string,
  card: GameCard,
  diceTotal: number,
  events: EngineResult['events']
): void {
  const player = state.players[playerId];
  if (!player) return;

  switch (card.effectType) {
    case 'RECEIVE_MONEY': {
      const amt = card.amount ?? 100;
      player.cash += amt;
      state.phase = 'MANAGING_PROPERTIES';
      break;
    }
    case 'PAY_MONEY': {
      const amt = card.amount ?? 50;
      const paid = chargePlayer(state, map, settings, playerId, amt, null, card.title, true, events);
      if (paid) state.phase = 'MANAGING_PROPERTIES';
      break;
    }
    case 'RELEASE_FROM_PRISON': {
      player.releaseCards += 1;
      state.phase = 'MANAGING_PROPERTIES';
      break;
    }
    case 'GO_TO_PRISON': {
      sendPlayerToPrison(state, map, playerId, card.title);
      state.phase = 'END_OF_TURN';
      break;
    }
    case 'MOVE_FORWARD': {
      const steps = card.amount ?? 3;
      const prev = player.position;
      const next = (prev + steps) % map.spaceCount;
      if (next < prev) {
        player.cash += START_PASS_BONUS;
        appendLog(state, 'SYSTEM', `${player.name} passed Start and collected $${START_PASS_BONUS}.`, playerId);
      }
      player.position = next;
      resolveLanding(state, map, settings, playerId, diceTotal, events);
      break;
    }
    case 'MOVE_BACKWARD': {
      const steps = card.amount ?? 3;
      player.position = (player.position - steps + map.spaceCount) % map.spaceCount;
      resolveLanding(state, map, settings, playerId, diceTotal, events);
      break;
    }
    case 'MOVE_TO_SPACE': {
      const target = card.targetSpaceIndex ?? 0;
      if (target < player.position || target === 0) {
        player.cash += START_PASS_BONUS;
        appendLog(state, 'SYSTEM', `${player.name} passed Start and collected $${START_PASS_BONUS}.`, playerId);
      }
      player.position = target;
      resolveLanding(state, map, settings, playerId, diceTotal, events);
      break;
    }
    case 'PAY_ALL_PLAYERS': {
      const perPlayer = card.amount ?? 25;
      const others = getActivePlayers(state).filter((p) => p.id !== playerId);
      const total = perPlayer * others.length;
      if (player.cash >= total) {
        player.cash -= total;
        others.forEach((o) => {
          o.cash += perPlayer;
        });
        state.phase = 'MANAGING_PROPERTIES';
      } else {
        chargePlayer(state, map, settings, playerId, total, null, card.title, false, events);
      }
      break;
    }
    case 'COLLECT_FROM_ALL_PLAYERS': {
      const perPlayer = card.amount ?? 50;
      const others = getActivePlayers(state).filter((p) => p.id !== playerId);
      others.forEach((o) => {
        const pay = Math.min(o.cash, perPlayer);
        o.cash -= pay;
        player.cash += pay;
      });
      state.phase = 'MANAGING_PROPERTIES';
      break;
    }
    case 'REPAIR_PROPERTIES': {
      let cost = 0;
      for (const owned of Object.values(state.properties)) {
        if (owned.ownerId !== playerId) continue;
        if (owned.houses === 5) cost += card.perHotelCost ?? 100;
        else cost += owned.houses * (card.perHouseCost ?? 25);
      }
      if (cost > 0) {
        const paid = chargePlayer(state, map, settings, playerId, cost, null, card.title, true, events);
        if (paid) state.phase = 'MANAGING_PROPERTIES';
      } else {
        state.phase = 'MANAGING_PROPERTIES';
      }
      break;
    }
  }
}

export function rollDice(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string,
  rng: RandomProvider = defaultRandomProvider
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);

  if (state.phase === 'GAME_OVER') return fail(rawState, 'Game is already over');
  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');
  if (state.phase !== 'ROLLING_DICE') return fail(rawState, `Cannot roll dice during ${state.phase}`);
  if (state.pendingDebt) return fail(rawState, 'Resolve pending debt first');

  const die1 = rng.rollDie();
  const die2 = rng.rollDie();
  const total = die1 + die2;
  const isDoubles = die1 === die2;
  const dice: DiceRollResult = { die1, die2, total, isDoubles };
  state.lastDice = dice;
  state.hasRolledThisTurn = true;

  const events: EngineResult['events'] = [
    { type: 'DICE', message: `${current.name} rolled ${die1} + ${die2} = ${total}`, playerId },
  ];
  appendLog(state, 'DICE', `${current.name} rolled ${die1} + ${die2} (${total})${isDoubles ? ' — DOUBLES!' : ''}.`, playerId);

  const player = state.players[playerId];

  // Prison handling
  if (player.inPrison) {
    if (isDoubles) {
      player.inPrison = false;
      player.prisonTurns = 0;
      player.doublesStreak = 0;
      appendLog(state, 'PRISON', `${player.name} rolled doubles and escaped Prison!`, playerId);
    } else {
      player.prisonTurns += 1;
      if (player.prisonTurns >= MAX_PRISON_TURNS) {
        appendLog(
          state,
          'PRISON',
          `${player.name} served ${MAX_PRISON_TURNS} turns and pays $${PRISON_BAIL_AMOUNT} bail to leave Prison.`,
          playerId
        );
        player.inPrison = false;
        player.prisonTurns = 0;
        const paid = chargePlayer(
          state,
          map,
          settings,
          playerId,
          PRISON_BAIL_AMOUNT,
          null,
          'Mandatory Prison Bail',
          true,
          events
        );
        if (!paid) {
          finalizeMutation(state, map, actionId);
          return { state, events };
        }
      } else {
        appendLog(
          state,
          'PRISON',
          `${player.name} stays in Prison (attempt ${player.prisonTurns}/${MAX_PRISON_TURNS}).`,
          playerId
        );
        state.phase = 'END_OF_TURN';
        finalizeMutation(state, map, actionId);
        return { state, events };
      }
    }
  } else if (isDoubles) {
    player.doublesStreak += 1;
    if (player.doublesStreak >= 3) {
      sendPlayerToPrison(state, map, playerId, 'Rolled 3 consecutive doubles');
      state.phase = 'END_OF_TURN';
      finalizeMutation(state, map, actionId);
      return { state, events };
    }
  } else {
    player.doublesStreak = 0;
  }

  // Move player
  state.phase = 'MOVING_PLAYER';
  const oldPos = player.position;
  const newPos = (oldPos + total) % map.spaceCount;
  if (newPos < oldPos) {
    player.cash += START_PASS_BONUS;
    const msg = `${player.name} passed Start and collected $${START_PASS_BONUS}!`;
    appendLog(state, 'SYSTEM', msg, playerId);
    events.push({ type: 'START_BONUS', message: msg, playerId, amount: START_PASS_BONUS });
  }
  player.position = newPos;

  resolveLanding(state, map, settings, playerId, total, events);
  finalizeMutation(state, map, actionId);
  return { state, events };
}

export function payPrisonBail(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);
  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');
  if (state.phase !== 'ROLLING_DICE') return fail(rawState, 'Pay bail before rolling');

  const player = state.players[playerId];
  if (!player.inPrison) return fail(rawState, 'You are not in Prison');
  if (player.cash < PRISON_BAIL_AMOUNT) {
    return fail(rawState, `Need $${PRISON_BAIL_AMOUNT} to pay bail`);
  }

  player.cash -= PRISON_BAIL_AMOUNT;
  if (settings.vacationCash) state.vacationPool += PRISON_BAIL_AMOUNT;
  player.inPrison = false;
  player.prisonTurns = 0;

  const msg = `${player.name} paid $${PRISON_BAIL_AMOUNT} bail and left Prison.`;
  appendLog(state, 'PRISON', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'PRISON_BAIL', message: msg, playerId }] };
}

export function usePrisonReleaseCard(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);
  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');
  if (state.phase !== 'ROLLING_DICE') return fail(rawState, 'Use release card before rolling');

  const player = state.players[playerId];
  if (!player.inPrison) return fail(rawState, 'You are not in Prison');
  if (player.releaseCards <= 0) return fail(rawState, 'No Prison release cards available');

  player.releaseCards -= 1;
  player.inPrison = false;
  player.prisonTurns = 0;

  const msg = `${player.name} used a Release Pass to exit Prison!`;
  appendLog(state, 'PRISON', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'PRISON_RELEASE', message: msg, playerId }] };
}

export function buyProperty(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);

  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');
  if (state.phase !== 'BUYING_PROPERTY' || state.pendingPurchaseSpaceIndex === null) {
    return fail(rawState, 'No property available to purchase');
  }

  const spaceIndex = state.pendingPurchaseSpaceIndex;
  const space = map.spaces[spaceIndex];
  if (!space?.property) return fail(rawState, 'Space is not purchasable');
  if (state.properties[spaceIndex]) return fail(rawState, 'Property is already owned');

  const player = state.players[playerId];
  if (player.cash < space.property.price) {
    return fail(rawState, `Insufficient cash (need $${space.property.price})`);
  }

  player.cash -= space.property.price;
  state.properties[spaceIndex] = {
    spaceIndex,
    ownerId: playerId,
    houses: 0,
    isMortgaged: false,
  };
  state.pendingPurchaseSpaceIndex = null;
  state.phase = 'MANAGING_PROPERTIES';

  const msg = `${player.name} bought ${space.name} for $${space.property.price}!`;
  appendLog(state, 'PROPERTY', msg, playerId);
  finalizeMutation(state, map, actionId);
  return {
    state,
    events: [{ type: 'PROPERTY_BOUGHT', message: msg, playerId, spaceIndex, amount: space.property.price }],
  };
}

export function declineProperty(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string,
  now = Date.now()
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);

  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');
  if (state.phase !== 'BUYING_PROPERTY' || state.pendingPurchaseSpaceIndex === null) {
    return fail(rawState, 'No property purchase pending');
  }

  const spaceIndex = state.pendingPurchaseSpaceIndex;
  const space = map.spaces[spaceIndex];
  state.pendingPurchaseSpaceIndex = null;

  if (settings.auctionEnabled && space?.property) {
    const eligible = getActivePlayers(state).map((p) => p.id);
    const auction: AuctionState = {
      id: `auc-${now}-${spaceIndex}`,
      spaceIndex,
      propertyName: space.name,
      startingPrice: Math.max(10, Math.floor(space.property.price * 0.5)),
      highestBid: 0,
      highestBidderId: null,
      highestBidderName: null,
      passedPlayerIds: [],
      eligiblePlayerIds: eligible,
      endsAt: now + AUCTION_DURATION_MS,
      status: 'ACTIVE',
    };
    state.activeAuction = auction;
    state.phase = 'AUCTION';
    const msg = `${current.name} declined ${space.name}. Live auction started!`;
    appendLog(state, 'AUCTION', msg, playerId);
    finalizeMutation(state, map, actionId);
    return { state, events: [{ type: 'AUCTION_STARTED', message: msg, spaceIndex }] };
  }

  state.phase = 'MANAGING_PROPERTIES';
  const msg = `${current.name} declined to buy ${space?.name ?? 'property'}.`;
  appendLog(state, 'PROPERTY', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'PROPERTY_DECLINED', message: msg, playerId, spaceIndex }] };
}

function finishAuction(state: GameState, map: BoardMapConfig, events: EngineResult['events']): void {
  const auction = state.activeAuction;
  if (!auction) return;

  if (auction.highestBidderId && auction.highestBid > 0) {
    const winner = state.players[auction.highestBidderId];
    if (winner && !winner.isBankrupt && winner.cash >= auction.highestBid) {
      winner.cash -= auction.highestBid;
      state.properties[auction.spaceIndex] = {
        spaceIndex: auction.spaceIndex,
        ownerId: winner.id,
        houses: 0,
        isMortgaged: false,
      };
      const msg = `${winner.name} won the auction for ${auction.propertyName} at $${auction.highestBid}!`;
      appendLog(state, 'AUCTION', msg, winner.id);
      events.push({
        type: 'AUCTION_WON',
        message: msg,
        playerId: winner.id,
        amount: auction.highestBid,
        spaceIndex: auction.spaceIndex,
      });
    }
  } else {
    const msg = `Auction for ${auction.propertyName} ended with no bids.`;
    appendLog(state, 'AUCTION', msg);
    events.push({ type: 'AUCTION_NO_BIDS', message: msg, spaceIndex: auction.spaceIndex });
  }

  state.activeAuction = null;
  state.phase = 'MANAGING_PROPERTIES';
}

export function placeBid(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  amount: number,
  actionId?: string,
  now = Date.now()
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const auction = state.activeAuction;

  if (state.phase !== 'AUCTION' || !auction || auction.status !== 'ACTIVE') {
    return fail(rawState, 'No active auction');
  }
  const player = state.players[playerId];
  if (!player || player.isBankrupt) return fail(rawState, 'Ineligible bidder');
  if (auction.passedPlayerIds.includes(playerId)) {
    return fail(rawState, 'You already passed in this auction');
  }
  const minBid = auction.highestBid > 0 ? auction.highestBid + 10 : auction.startingPrice;
  if (!Number.isInteger(amount) || amount < minBid) {
    return fail(rawState, `Bid must be at least $${minBid}`);
  }
  if (player.cash < amount) {
    return fail(rawState, 'Insufficient cash for this bid');
  }

  auction.highestBid = amount;
  auction.highestBidderId = playerId;
  auction.highestBidderName = player.name;
  // Extend timer slightly on late bids (anti-sniping up to 8s remaining)
  auction.endsAt = Math.max(auction.endsAt, now + 8000);

  const msg = `${player.name} bid $${amount} for ${auction.propertyName}.`;
  appendLog(state, 'AUCTION', msg, playerId);
  const events: EngineResult['events'] = [{ type: 'AUCTION_BID', message: msg, playerId, amount }];

  // If all other eligible players passed, close immediately
  const remaining = auction.eligiblePlayerIds.filter(
    (id) => id !== playerId && !auction.passedPlayerIds.includes(id)
  );
  if (remaining.length === 0) {
    finishAuction(state, map, events);
  }

  finalizeMutation(state, map, actionId);
  return { state, events };
}

export function passAuction(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const auction = state.activeAuction;

  if (state.phase !== 'AUCTION' || !auction || auction.status !== 'ACTIVE') {
    return fail(rawState, 'No active auction');
  }
  if (!auction.eligiblePlayerIds.includes(playerId)) {
    return fail(rawState, 'Not an eligible auction participant');
  }
  if (!auction.passedPlayerIds.includes(playerId)) {
    auction.passedPlayerIds.push(playerId);
  }

  const events: EngineResult['events'] = [];
  const activeBidders = auction.eligiblePlayerIds.filter(
    (id) => !auction.passedPlayerIds.includes(id)
  );

  if (
    activeBidders.length === 0 ||
    (activeBidders.length === 1 && auction.highestBidderId === activeBidders[0])
  ) {
    finishAuction(state, map, events);
  }

  finalizeMutation(state, map, actionId);
  return { state, events };
}

export function resolveExpiredAuction(
  rawState: GameState,
  settings: GameSettings,
  now = Date.now()
): EngineResult {
  if (
    rawState.phase !== 'AUCTION' ||
    !rawState.activeAuction ||
    rawState.activeAuction.endsAt > now
  ) {
    return { state: rawState, events: [] };
  }
  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const events: EngineResult['events'] = [];
  finishAuction(state, map, events);
  finalizeMutation(state, map);
  return { state, events };
}

export function buildHouseOrHotel(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  spaceIndex: number,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);

  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');
  if (state.phase !== 'MANAGING_PROPERTIES' && state.phase !== 'ROLLING_DICE') {
    return fail(rawState, 'Cannot build in current phase');
  }
  if (state.pendingDebt) return fail(rawState, 'Resolve pending debt before building');

  const check = canBuildOnSpace(state, map, settings, playerId, spaceIndex);
  if (!check.ok || check.cost === undefined) {
    return fail(rawState, check.reason ?? 'Cannot build here');
  }

  const player = state.players[playerId];
  const owned = state.properties[spaceIndex];
  const space = map.spaces[spaceIndex];
  player.cash -= check.cost;
  owned.houses += 1;

  const label = check.isHotel ? 'a Hotel' : `House #${owned.houses}`;
  const msg = `${player.name} built ${label} on ${space.name} for $${check.cost}.`;
  appendLog(state, 'PROPERTY', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'BUILDING_BUILT', message: msg, playerId, spaceIndex }] };
}

export function sellHouseOrHotel(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  spaceIndex: number,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);
  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');

  const check = canSellBuildingOnSpace(state, map, settings, playerId, spaceIndex);
  if (!check.ok || check.refund === undefined) {
    return fail(rawState, check.reason ?? 'Cannot sell building');
  }

  const player = state.players[playerId];
  const owned = state.properties[spaceIndex];
  const space = map.spaces[spaceIndex];
  owned.houses -= 1;
  player.cash += check.refund;

  const msg = `${player.name} sold a building on ${space.name} for $${check.refund}.`;
  appendLog(state, 'PROPERTY', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'BUILDING_SOLD', message: msg, playerId, spaceIndex }] };
}

export function mortgageProperty(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  spaceIndex: number,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;
  if (!settings.mortgageEnabled) return fail(rawState, 'Mortgages are disabled in room settings');

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);
  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');

  const space = map.spaces[spaceIndex];
  const owned = state.properties[spaceIndex];
  if (!space?.property || !owned || owned.ownerId !== playerId) {
    return fail(rawState, 'You do not own this property');
  }
  if (owned.isMortgaged) return fail(rawState, 'Property is already mortgaged');

  // Cannot mortgage if any property in the color group has buildings
  if (space.type === 'PROPERTY') {
    const groupSpaces = getSpacesInColorGroup(map, space.property.colorGroup);
    if (groupSpaces.some((s) => (state.properties[s.index]?.houses ?? 0) > 0)) {
      return fail(rawState, 'Sell all houses/hotels in this color group before mortgaging');
    }
  }

  owned.isMortgaged = true;
  state.players[playerId].cash += space.property.mortgageValue;

  const msg = `${state.players[playerId].name} mortgaged ${space.name} for $${space.property.mortgageValue}.`;
  appendLog(state, 'PROPERTY', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'PROPERTY_MORTGAGED', message: msg, playerId, spaceIndex }] };
}

export function unmortgageProperty(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  spaceIndex: number,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;
  if (!settings.mortgageEnabled) return fail(rawState, 'Mortgages are disabled in room settings');

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);
  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');

  const space = map.spaces[spaceIndex];
  const owned = state.properties[spaceIndex];
  if (!space?.property || !owned || owned.ownerId !== playerId) {
    return fail(rawState, 'You do not own this property');
  }
  if (!owned.isMortgaged) return fail(rawState, 'Property is not mortgaged');

  const cost = Math.ceil(space.property.mortgageValue * 1.1);
  if (state.players[playerId].cash < cost) {
    return fail(rawState, `Need $${cost} to unmortgage (includes 10% fee)`);
  }

  state.players[playerId].cash -= cost;
  owned.isMortgaged = false;

  const msg = `${state.players[playerId].name} unmortgaged ${space.name} for $${cost}.`;
  appendLog(state, 'PROPERTY', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'PROPERTY_UNMORTGAGED', message: msg, playerId, spaceIndex }] };
}

export function settlePendingDebt(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const debt = state.pendingDebt;
  if (!debt || debt.playerId !== playerId) return fail(rawState, 'No pending debt');

  const player = state.players[playerId];
  if (player.cash < debt.amount) {
    return fail(rawState, `Raise $${debt.amount - player.cash} more to settle debt`);
  }

  player.cash -= debt.amount;
  if (debt.creditorId && state.players[debt.creditorId] && !state.players[debt.creditorId].isBankrupt) {
    state.players[debt.creditorId].cash += debt.amount;
  } else if (debt.goesToVacationPool && settings.vacationCash) {
    state.vacationPool += debt.amount;
  }
  state.pendingDebt = null;
  state.phase = 'MANAGING_PROPERTIES';

  const msg = `${player.name} settled $${debt.amount} (${debt.reason}).`;
  appendLog(state, 'SYSTEM', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'DEBT_SETTLED', message: msg, playerId }] };
}

export function declareBankruptcy(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const player = state.players[playerId];
  if (!player || player.isBankrupt) return fail(rawState, 'Player already bankrupt');

  const current = getCurrentPlayer(state);
  if (!current || current.id !== playerId) return fail(rawState, 'Can only declare bankruptcy on your turn');

  const events: EngineResult['events'] = [];
  const creditorId = state.pendingDebt?.creditorId ?? null;
  const reason = state.pendingDebt?.reason ?? 'Voluntary Bankruptcy';
  performBankruptcy(state, map, playerId, creditorId, reason, events);
  finalizeMutation(state, map, actionId);
  return { state, events };
}

function validateTradeItems(
  state: GameState,
  map: BoardMapConfig,
  ownerId: string,
  items: TradeOfferItems
): string | null {
  const player = state.players[ownerId];
  if (!player || player.isBankrupt) return 'Invalid player in trade';
  if (!Number.isInteger(items.cash) || items.cash < 0) return 'Invalid trade cash amount';
  if (player.cash < items.cash) return `${player.name} does not have $${items.cash}`;

  for (const idx of items.propertyIndices) {
    const owned = state.properties[idx];
    if (!owned || owned.ownerId !== ownerId) {
      return `${player.name} does not own space #${idx}`;
    }
    const space = map.spaces[idx];
    if (space?.property) {
      const groupSpaces = getSpacesInColorGroup(map, space.property.colorGroup);
      if (groupSpaces.some((s) => (state.properties[s.index]?.houses ?? 0) > 0)) {
        return `Sell buildings on ${space.name}'s color group before trading`;
      }
    }
  }
  return null;
}

export function proposeTrade(
  rawState: GameState,
  settings: GameSettings,
  fromPlayerId: string,
  toPlayerId: string,
  offer: TradeOfferItems,
  request: TradeOfferItems,
  actionId?: string,
  now = Date.now()
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  if (state.phase === 'GAME_OVER') return fail(rawState, 'Game is over');
  if (fromPlayerId === toPlayerId) return fail(rawState, 'Cannot trade with yourself');

  const err1 = validateTradeItems(state, map, fromPlayerId, offer);
  if (err1) return fail(rawState, err1);
  const err2 = validateTradeItems(state, map, toPlayerId, request);
  if (err2) return fail(rawState, err2);

  if (
    offer.cash === 0 &&
    offer.propertyIndices.length === 0 &&
    request.cash === 0 &&
    request.propertyIndices.length === 0
  ) {
    return fail(rawState, 'Trade cannot be empty');
  }

  const trade: TradeState = {
    id: `trd-${now}-${Math.random().toString(36).slice(2, 7)}`,
    fromPlayerId,
    toPlayerId,
    offer,
    request,
    status: 'PENDING',
    fromConfirmed: true,
    toConfirmed: false,
    createdAt: now,
    updatedAt: now,
  };

  state.activeTrades.push(trade);
  const fromPlayer = state.players[fromPlayerId];
  const toPlayer = state.players[toPlayerId];
  const msg = `${fromPlayer.name} proposed a trade to ${toPlayer.name}.`;
  appendLog(state, 'TRADE', msg, fromPlayerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'TRADE_PROPOSED', message: msg, playerId: fromPlayerId }] };
}

export function respondTrade(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  tradeId: string,
  action: 'ACCEPT' | 'REJECT' | 'COUNTER' | 'CANCEL',
  counterOffer?: { offer: TradeOfferItems; request: TradeOfferItems },
  actionId?: string,
  now = Date.now()
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const trade = state.activeTrades.find((t) => t.id === tradeId);
  if (!trade) return fail(rawState, 'Trade not found');
  if (trade.status !== 'PENDING' && trade.status !== 'COUNTERED') {
    return fail(rawState, 'Trade is no longer active');
  }

  if (action === 'CANCEL') {
    if (trade.fromPlayerId !== playerId && trade.toPlayerId !== playerId) {
      return fail(rawState, 'Not a trade participant');
    }
    trade.status = 'CANCELLED';
    trade.updatedAt = now;
    const msg = `${state.players[playerId]?.name ?? 'Player'} cancelled the trade.`;
    appendLog(state, 'TRADE', msg, playerId);
    finalizeMutation(state, map, actionId);
    return { state, events: [{ type: 'TRADE_CANCELLED', message: msg, playerId }] };
  }

  if (action === 'REJECT') {
    if (trade.fromPlayerId !== playerId && trade.toPlayerId !== playerId) {
      return fail(rawState, 'Not a trade participant');
    }
    trade.status = 'REJECTED';
    trade.updatedAt = now;
    const msg = `${state.players[playerId]?.name ?? 'Player'} rejected the trade.`;
    appendLog(state, 'TRADE', msg, playerId);
    finalizeMutation(state, map, actionId);
    return { state, events: [{ type: 'TRADE_REJECTED', message: msg, playerId }] };
  }

  if (action === 'COUNTER') {
    if (!counterOffer) return fail(rawState, 'Counteroffer payload required');
    if (trade.fromPlayerId !== playerId && trade.toPlayerId !== playerId) {
      return fail(rawState, 'Not a trade participant');
    }

    const otherId = trade.fromPlayerId === playerId ? trade.toPlayerId : trade.fromPlayerId;
    const err1 = validateTradeItems(state, map, playerId, counterOffer.offer);
    if (err1) return fail(rawState, err1);
    const err2 = validateTradeItems(state, map, otherId, counterOffer.request);
    if (err2) return fail(rawState, err2);

    // Re-orient trade so fromPlayerId is the one sending the counteroffer
    trade.fromPlayerId = playerId;
    trade.toPlayerId = otherId;
    trade.offer = counterOffer.offer;
    trade.request = counterOffer.request;
    trade.fromConfirmed = true;
    trade.toConfirmed = false;
    trade.status = 'COUNTERED';
    trade.updatedAt = now;

    const msg = `${state.players[playerId].name} sent a counteroffer to ${state.players[otherId].name}.`;
    appendLog(state, 'TRADE', msg, playerId);
    finalizeMutation(state, map, actionId);
    return { state, events: [{ type: 'TRADE_COUNTERED', message: msg, playerId }] };
  }

  // ACCEPT
  if (playerId === trade.fromPlayerId) {
    trade.fromConfirmed = true;
  } else if (playerId === trade.toPlayerId) {
    trade.toConfirmed = true;
  } else {
    return fail(rawState, 'Not a trade participant');
  }

  if (!trade.fromConfirmed || !trade.toConfirmed) {
    trade.updatedAt = now;
    finalizeMutation(state, map, actionId);
    return { state, events: [] };
  }

  const errFrom = validateTradeItems(state, map, trade.fromPlayerId, trade.offer);
  if (errFrom) return fail(rawState, errFrom);
  const errTo = validateTradeItems(state, map, trade.toPlayerId, trade.request);
  if (errTo) return fail(rawState, errTo);

  const pFrom = state.players[trade.fromPlayerId];
  const pTo = state.players[trade.toPlayerId];

  pFrom.cash = pFrom.cash - trade.offer.cash + trade.request.cash;
  pTo.cash = pTo.cash - trade.request.cash + trade.offer.cash;

  for (const idx of trade.offer.propertyIndices) {
    state.properties[idx].ownerId = trade.toPlayerId;
  }
  for (const idx of trade.request.propertyIndices) {
    state.properties[idx].ownerId = trade.fromPlayerId;
  }

  trade.status = 'ACCEPTED';
  trade.updatedAt = now;

  const msg = `Trade completed between ${pFrom.name} and ${pTo.name}!`;
  appendLog(state, 'TRADE', msg, playerId);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'TRADE_ACCEPTED', message: msg, playerId }] };
}

export function endTurn(
  rawState: GameState,
  settings: GameSettings,
  playerId: string,
  actionId?: string
): EngineResult {
  const dup = checkDuplicateAction(rawState, actionId);
  if (dup) return dup;

  const state = cloneState(rawState);
  const map = getBoardMap(settings.mapId);
  const current = getCurrentPlayer(state);

  if (state.phase === 'GAME_OVER') return fail(rawState, 'Game is over');
  if (!current || current.id !== playerId) return fail(rawState, 'Not your turn');
  if (state.pendingDebt) return fail(rawState, 'Resolve pending debt before ending turn');
  if (state.pendingPurchaseSpaceIndex !== null) {
    return fail(rawState, 'Buy or decline the property before ending turn');
  }
  if (state.phase === 'AUCTION') return fail(rawState, 'Finish the active auction first');
  if (!state.hasRolledThisTurn && !current.isBankrupt) {
    return fail(rawState, 'Roll dice before ending your turn');
  }

  const active = getActivePlayers(state);
  if (active.length <= 1) {
    state.phase = 'GAME_OVER';
    state.winnerId = active[0]?.id ?? null;
    state.endedAt = Date.now();
    finalizeMutation(state, map, actionId);
    return { state, events: [] };
  }

  // Bonus extra roll on doubles if not in prison & rolled doubles & didn't hit 3 doubles
  if (
    !current.isBankrupt &&
    !current.inPrison &&
    state.lastDice?.isDoubles &&
    current.doublesStreak > 0 &&
    state.phase !== 'END_OF_TURN'
  ) {
    state.hasRolledThisTurn = false;
    state.phase = 'ROLLING_DICE';
    const msg = `${current.name} rolled doubles and gets another roll!`;
    appendLog(state, 'SYSTEM', msg, current.id);
    finalizeMutation(state, map, actionId);
    return { state, events: [{ type: 'EXTRA_ROLL', message: msg, playerId: current.id }] };
  }

  // Advance to next non-bankrupt player
  const total = state.playerOrder.length;
  let nextIdx = (state.currentTurnIndex + 1) % total;
  let wrappedRound = nextIdx <= state.currentTurnIndex;

  for (let steps = 0; steps < total; steps++) {
    const candidate = state.players[state.playerOrder[nextIdx]];
    if (candidate && !candidate.isBankrupt) break;
    nextIdx = (nextIdx + 1) % total;
    if (nextIdx === 0) wrappedRound = true;
  }

  if (wrappedRound) {
    state.round += 1;
  }
  state.currentTurnIndex = nextIdx;
  state.hasRolledThisTurn = false;
  state.lastDice = null;
  state.phase = 'ROLLING_DICE';

  const nextPlayer = getCurrentPlayer(state);
  const msg = `${nextPlayer?.name ?? 'Next player'}'s turn (Round ${state.round}).`;
  appendLog(state, 'SYSTEM', msg, nextPlayer?.id);
  finalizeMutation(state, map, actionId);
  return { state, events: [{ type: 'TURN_CHANGED', message: msg, playerId: nextPlayer?.id }] };
}

export type BotAction =
  | { type: 'ROLL_DICE' }
  | { type: 'PAY_BAIL' }
  | { type: 'USE_RELEASE_CARD' }
  | { type: 'BUY_PROPERTY' }
  | { type: 'DECLINE_PROPERTY' }
  | { type: 'BUILD'; spaceIndex: number }
  | { type: 'SELL_BUILDING'; spaceIndex: number }
  | { type: 'MORTGAGE'; spaceIndex: number }
  | { type: 'SETTLE_DEBT' }
  | { type: 'DECLARE_BANKRUPTCY' }
  | { type: 'END_TURN' }
  | { type: 'AUCTION_BID'; playerId: string; amount: number }
  | { type: 'AUCTION_PASS'; playerId: string };

export function computeBotDecision(
  state: GameState,
  settings: GameSettings
): BotAction | null {
  const map = getBoardMap(settings.mapId);

  // Check if any bot needs to act in an auction
  if (state.phase === 'AUCTION' && state.activeAuction) {
    const auc = state.activeAuction;
    const space = map.spaces[auc.spaceIndex];
    const fairValue = space?.property?.price ?? 200;
    const bots = auc.eligiblePlayerIds
      .map((id) => state.players[id])
      .filter((p): p is PlayerState => Boolean(p && p.isBot && !p.isBankrupt && !auc.passedPlayerIds.includes(p.id)));

    for (const bot of bots) {
      if (auc.highestBidderId === bot.id) continue;
      const nextBid = auc.highestBid > 0 ? auc.highestBid + 10 : auc.startingPrice;
      if (nextBid <= Math.floor(fairValue * 0.9) && bot.cash >= nextBid + 100) {
        return { type: 'AUCTION_BID', playerId: bot.id, amount: nextBid };
      }
      return { type: 'AUCTION_PASS', playerId: bot.id };
    }
    return null;
  }

  const current = getCurrentPlayer(state);
  if (!current || !current.isBot || state.phase === 'GAME_OVER') return null;

  if (state.pendingDebt && state.pendingDebt.playerId === current.id) {
    if (current.cash >= state.pendingDebt.amount) return { type: 'SETTLE_DEBT' };
    // Try selling a building or mortgaging
    for (const owned of Object.values(state.properties)) {
      if (owned.ownerId !== current.id) continue;
      const sellCheck = canSellBuildingOnSpace(state, map, settings, current.id, owned.spaceIndex);
      if (sellCheck.ok) return { type: 'SELL_BUILDING', spaceIndex: owned.spaceIndex };
      if (settings.mortgageEnabled && !owned.isMortgaged && owned.houses === 0) {
        return { type: 'MORTGAGE', spaceIndex: owned.spaceIndex };
      }
    }
    return { type: 'DECLARE_BANKRUPTCY' };
  }

  if (state.phase === 'ROLLING_DICE') {
    if (current.inPrison) {
      if (current.releaseCards > 0) return { type: 'USE_RELEASE_CARD' };
      if (current.cash >= PRISON_BAIL_AMOUNT + 200) return { type: 'PAY_BAIL' };
    }
    return { type: 'ROLL_DICE' };
  }

  if (state.phase === 'BUYING_PROPERTY' && state.pendingPurchaseSpaceIndex !== null) {
    const space = map.spaces[state.pendingPurchaseSpaceIndex];
    const price = space?.property?.price ?? 0;
    if (current.cash >= price + 80 || (current.cash >= price && price <= 220)) {
      return { type: 'BUY_PROPERTY' };
    }
    return { type: 'DECLINE_PROPERTY' };
  }

  if (state.phase === 'MANAGING_PROPERTIES') {
    // Build if bot has comfortable cash reserve
    for (const owned of Object.values(state.properties)) {
      if (owned.ownerId !== current.id) continue;
      const check = canBuildOnSpace(state, map, settings, current.id, owned.spaceIndex);
      if (check.ok && check.cost && current.cash - check.cost >= 250) {
        return { type: 'BUILD', spaceIndex: owned.spaceIndex };
      }
    }
    return { type: 'END_TURN' };
  }

  if (state.phase === 'END_OF_TURN') {
    return { type: 'END_TURN' };
  }

  return null;
}
