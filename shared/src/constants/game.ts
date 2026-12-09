import { z } from 'zod';
import { ColorGroup, GameSettings, PlayerTokenOption } from '../types/index.js';

export const START_PASS_BONUS = 200;
export const PRISON_BAIL_AMOUNT = 50;
export const MAX_PRISON_TURNS = 3;
export const AUCTION_DURATION_MS = 20000;
export const MAX_LOGS_IN_STATE = 60;
export const MAX_PROCESSED_ACTION_IDS = 300;

export const STARTING_CASH_OPTIONS = [1000, 1500, 2000, 2500, 3000, 5000] as const;
export const MAX_PLAYERS_OPTIONS = [2, 3, 4, 5, 6, 7, 8] as const;

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  maxPlayers: 4,
  isPrivate: true,
  allowBots: false,
  onlyLoggedIn: false,
  mapId: 'classic-world',
  doubleRentFullSet: true,
  vacationCash: true,
  auctionEnabled: true,
  noRentInPrison: false,
  mortgageEnabled: true,
  evenBuild: true,
  startingCash: 1500,
  randomizeOrder: true,
};

export const GameSettingsSchema = z.object({
  maxPlayers: z.number().int().min(2).max(8),
  isPrivate: z.boolean(),
  allowBots: z.boolean(),
  onlyLoggedIn: z.boolean(),
  mapId: z.string().min(1).max(64),
  doubleRentFullSet: z.boolean(),
  vacationCash: z.boolean(),
  auctionEnabled: z.boolean(),
  noRentInPrison: z.boolean(),
  mortgageEnabled: z.boolean(),
  evenBuild: z.boolean(),
  startingCash: z.number().int().min(500).max(10000),
  randomizeOrder: z.boolean(),
});

export const COLOR_GROUP_HEX: Record<ColorGroup, string> = {
  BROWN: '#9C6644',
  LIGHT_BLUE: '#38BDF8',
  PINK: '#EC4899',
  ORANGE: '#F97316',
  RED: '#EF4444',
  YELLOW: '#EAB308',
  GREEN: '#22C55E',
  DARK_BLUE: '#6366F1',
  AIRPORT: '#A855F7',
  UTILITY: '#14B8A6',
};

export const PLAYER_AVATARS = [
  '🦊',
  '🦁',
  '🐼',
  '🦉',
  '🐙',
  '🦄',
  '🐺',
  '🐯',
  '🐉',
  '🦅',
  '🦈',
  '🐝',
] as const;

export const PLAYER_TOKENS: PlayerTokenOption[] = [
  { id: 'crown', name: 'Crown', color: '#8B70E8', icon: '👑' },
  { id: 'rocket', name: 'Rocket', color: '#39C982', icon: '🚀' },
  { id: 'gem', name: 'Diamond', color: '#38BDF8', icon: '💎' },
  { id: 'bolt', name: 'Lightning', color: '#F59E0B', icon: '⚡' },
  { id: 'flame', name: 'Flame', color: '#ED5B70', icon: '🔥' },
  { id: 'star', name: 'Nova', color: '#EC4899', icon: '🌟' },
  { id: 'compass', name: 'Compass', color: '#14B8A6', icon: '🧭' },
  { id: 'trophy', name: 'Trophy', color: '#A3E635', icon: '🏆' },
];
