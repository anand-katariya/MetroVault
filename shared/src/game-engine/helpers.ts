import {
  BoardMapConfig,
  BoardSpaceConfig,
  ColorGroup,
  GameEventLog,
  GameRankingEntry,
  GameSettings,
  GameState,
  PlayerState,
} from '../types/index.js';
import { MAX_LOGS_IN_STATE, MAX_PROCESSED_ACTION_IDS } from '../constants/game.js';

export function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

export function appendLog(
  state: GameState,
  type: GameEventLog['type'],
  message: string,
  playerId?: string,
  timestamp = Date.now()
): void {
  const entry: GameEventLog = {
    id: `${timestamp}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    message,
    playerId,
    timestamp,
  };
  state.logs.push(entry);
  if (state.logs.length > MAX_LOGS_IN_STATE) {
    state.logs = state.logs.slice(state.logs.length - MAX_LOGS_IN_STATE);
  }
}

export function recordActionId(state: GameState, actionId?: string): void {
  if (!actionId) return;
  state.processedActionIds.push(actionId);
  if (state.processedActionIds.length > MAX_PROCESSED_ACTION_IDS) {
    state.processedActionIds = state.processedActionIds.slice(
      state.processedActionIds.length - MAX_PROCESSED_ACTION_IDS
    );
  }
}

export function getCurrentPlayer(state: GameState): PlayerState | null {
  const playerId = state.playerOrder[state.currentTurnIndex];
  if (!playerId) return null;
  return state.players[playerId] ?? null;
}

export function getActivePlayers(state: GameState): PlayerState[] {
  return state.playerOrder
    .map((id) => state.players[id])
    .filter((p): p is PlayerState => Boolean(p && !p.isBankrupt));
}

export function getSpacesInColorGroup(
  map: BoardMapConfig,
  colorGroup: ColorGroup
): BoardSpaceConfig[] {
  return map.spaces.filter((s) => s.property?.colorGroup === colorGroup);
}

export function ownsFullColorGroup(
  state: GameState,
  map: BoardMapConfig,
  playerId: string,
  colorGroup: ColorGroup
): boolean {
  const groupSpaces = getSpacesInColorGroup(map, colorGroup);
  if (groupSpaces.length === 0) return false;
  return groupSpaces.every((s) => state.properties[s.index]?.ownerId === playerId);
}

export function calculateRent(
  state: GameState,
  map: BoardMapConfig,
  settings: GameSettings,
  spaceIndex: number,
  diceTotal: number
): number {
  const space = map.spaces[spaceIndex];
  const owned = state.properties[spaceIndex];
  if (!space?.property || !owned) return 0;
  if (owned.isMortgaged) return 0;

  const owner = state.players[owned.ownerId];
  if (!owner || owner.isBankrupt) return 0;
  if (settings.noRentInPrison && owner.inPrison) return 0;

  if (space.type === 'AIRPORT') {
    const ownedAirports = map.spaces.filter(
      (s) =>
        s.type === 'AIRPORT' &&
        state.properties[s.index]?.ownerId === owned.ownerId &&
        !state.properties[s.index]?.isMortgaged
    ).length;
    return 25 * Math.pow(2, Math.max(0, ownedAirports - 1));
  }

  if (space.type === 'UTILITY') {
    const ownedUtilities = map.spaces.filter(
      (s) =>
        s.type === 'UTILITY' &&
        state.properties[s.index]?.ownerId === owned.ownerId &&
        !state.properties[s.index]?.isMortgaged
    ).length;
    const multiplier = ownedUtilities >= 2 ? 10 : 4;
    return Math.max(1, diceTotal) * multiplier;
  }

  const prop = space.property;
  if (owned.houses === 5) return prop.rentWithHotel ?? prop.baseRent * 10;
  if (owned.houses === 4) return prop.rentWith4Houses ?? prop.baseRent * 8;
  if (owned.houses === 3) return prop.rentWith3Houses ?? prop.baseRent * 6;
  if (owned.houses === 2) return prop.rentWith2Houses ?? prop.baseRent * 4;
  if (owned.houses === 1) return prop.rentWith1House ?? prop.baseRent * 2;

  const hasFullSet = ownsFullColorGroup(state, map, owned.ownerId, prop.colorGroup);
  if (hasFullSet && settings.doubleRentFullSet) {
    return prop.baseRent * 2;
  }
  return prop.baseRent;
}

export function calculatePlayerNetWorth(
  state: GameState,
  map: BoardMapConfig,
  playerId: string
): number {
  const player = state.players[playerId];
  if (!player) return 0;
  if (player.isBankrupt) return 0;

  let total = player.cash;
  for (const owned of Object.values(state.properties)) {
    if (owned.ownerId !== playerId) continue;
    const space = map.spaces[owned.spaceIndex];
    if (!space?.property) continue;
    total += owned.isMortgaged
      ? space.property.mortgageValue
      : space.property.price;
    if (owned.houses > 0) {
      const buildingCost =
        owned.houses === 5
          ? 4 * space.property.houseCost + space.property.hotelCost
          : owned.houses * space.property.houseCost;
      total += Math.floor(buildingCost * 0.5);
    }
  }
  return total;
}

export function calculateMaxLiquidationCash(
  state: GameState,
  map: BoardMapConfig,
  settings: GameSettings,
  playerId: string
): number {
  const player = state.players[playerId];
  if (!player) return 0;
  let raisable = 0;

  for (const owned of Object.values(state.properties)) {
    if (owned.ownerId !== playerId) continue;
    const space = map.spaces[owned.spaceIndex];
    if (!space?.property) continue;

    if (owned.houses > 0) {
      const totalBuildCost =
        owned.houses === 5
          ? 4 * space.property.houseCost + space.property.hotelCost
          : owned.houses * space.property.houseCost;
      raisable += Math.floor(totalBuildCost * 0.5);
    }
    if (settings.mortgageEnabled && !owned.isMortgaged) {
      raisable += space.property.mortgageValue;
    }
  }

  return player.cash + raisable;
}

export function buildRankings(
  state: GameState,
  map: BoardMapConfig
): GameRankingEntry[] {
  const entries = Object.values(state.players).map((p) => {
    const propertiesOwned = Object.values(state.properties).filter(
      (prop) => prop.ownerId === p.id
    ).length;
    return {
      playerId: p.id,
      name: p.name,
      avatar: p.avatar,
      tokenColor: p.tokenColor,
      rank: 0,
      netWorth: calculatePlayerNetWorth(state, map, p.id),
      cash: p.cash,
      propertiesOwned,
      isBankrupt: p.isBankrupt,
      bankruptOrder: p.bankruptOrder ?? 999,
    };
  });

  entries.sort((a, b) => {
    if (a.isBankrupt !== b.isBankrupt) return a.isBankrupt ? 1 : -1;
    if (a.isBankrupt && b.isBankrupt) return b.bankruptOrder - a.bankruptOrder;
    return b.netWorth - a.netWorth;
  });

  return entries.map((e, idx) => ({
    playerId: e.playerId,
    name: e.name,
    avatar: e.avatar,
    tokenColor: e.tokenColor,
    rank: idx + 1,
    netWorth: e.netWorth,
    cash: e.cash,
    propertiesOwned: e.propertiesOwned,
    isBankrupt: e.isBankrupt,
  }));
}

export function canBuildOnSpace(
  state: GameState,
  map: BoardMapConfig,
  settings: GameSettings,
  playerId: string,
  spaceIndex: number
): { ok: boolean; reason?: string; cost?: number; isHotel?: boolean } {
  const player = state.players[playerId];
  const space = map.spaces[spaceIndex];
  const owned = state.properties[spaceIndex];

  if (!player || player.isBankrupt) return { ok: false, reason: 'Invalid player' };
  if (!space?.property || space.type !== 'PROPERTY') {
    return { ok: false, reason: 'Only city properties can be developed' };
  }
  if (!owned || owned.ownerId !== playerId) {
    return { ok: false, reason: 'You do not own this property' };
  }
  if (owned.isMortgaged) {
    return { ok: false, reason: 'Cannot build on a mortgaged property' };
  }
  if (owned.houses >= 5) {
    return { ok: false, reason: 'Maximum development (Hotel) already built' };
  }

  const groupSpaces = getSpacesInColorGroup(map, space.property.colorGroup);
  const ownsAll = groupSpaces.every((s) => state.properties[s.index]?.ownerId === playerId);
  if (!ownsAll) {
    return { ok: false, reason: 'Must own the complete color group to build' };
  }
  if (groupSpaces.some((s) => state.properties[s.index]?.isMortgaged)) {
    return { ok: false, reason: 'All properties in the color group must be unmortgaged' };
  }

  if (settings.evenBuild) {
    const minHouses = Math.min(
      ...groupSpaces.map((s) => state.properties[s.index]?.houses ?? 0)
    );
    if (owned.houses > minHouses) {
      return {
        ok: false,
        reason: 'Even build rule: develop other properties in this group first',
      };
    }
  }

  const isHotel = owned.houses === 4;
  const cost = isHotel ? space.property.hotelCost : space.property.houseCost;
  if (player.cash < cost) {
    return { ok: false, reason: `Insufficient cash (need $${cost})` };
  }

  return { ok: true, cost, isHotel };
}

export function canSellBuildingOnSpace(
  state: GameState,
  map: BoardMapConfig,
  settings: GameSettings,
  playerId: string,
  spaceIndex: number
): { ok: boolean; reason?: string; refund?: number } {
  const space = map.spaces[spaceIndex];
  const owned = state.properties[spaceIndex];

  if (!space?.property || !owned || owned.ownerId !== playerId) {
    return { ok: false, reason: 'You do not own this property' };
  }
  if (owned.houses <= 0) {
    return { ok: false, reason: 'No buildings to sell on this property' };
  }

  if (settings.evenBuild) {
    const groupSpaces = getSpacesInColorGroup(map, space.property.colorGroup);
    const maxHouses = Math.max(
      ...groupSpaces.map((s) => state.properties[s.index]?.houses ?? 0)
    );
    if (owned.houses < maxHouses) {
      return {
        ok: false,
        reason: 'Even build rule: sell buildings from more developed properties first',
      };
    }
  }

  const cost =
    owned.houses === 5 ? space.property.hotelCost : space.property.houseCost;
  return { ok: true, refund: Math.floor(cost * 0.5) };
}
