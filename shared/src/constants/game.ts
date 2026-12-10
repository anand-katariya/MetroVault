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

export const INDIA_COLOR_GROUP_HEX: Record<ColorGroup, string> = {
  BROWN: '#4ADE80', // Affordable destinations — Light green
  LIGHT_BLUE: '#38BDF8', // Growing cities — Sky blue
  PINK: '#EC4899', // Cultural destinations — Pink
  ORANGE: '#F97316', // Eastern India — Orange
  RED: '#14B8A6', // Southern India — Teal
  YELLOW: '#EF4444', // Major commercial — Red
  GREEN: '#FFC857', // Iconic landmarks — Golden saffron
  DARK_BLUE: '#7C3AED', // Premium destinations — Deep purple
  AIRPORT: '#FF9933', // Indian Railways — Saffron
  UTILITY: '#06B6D4', // National Utilities — Cyan
};

export function getMapColorGroupHex(mapId: string, colorGroup: ColorGroup): string {
  if (mapId === 'india') {
    return INDIA_COLOR_GROUP_HEX[colorGroup];
  }
  return COLOR_GROUP_HEX[colorGroup];
}

export function getMapColorGroupLabel(mapId: string, colorGroup: ColorGroup): string {
  if (mapId === 'india') {
    const labels: Record<ColorGroup, string> = {
      BROWN: 'Affordable',
      LIGHT_BLUE: 'Growing Cities',
      PINK: 'Cultural',
      ORANGE: 'Eastern India',
      RED: 'Southern India',
      YELLOW: 'Commercial',
      GREEN: 'Landmarks',
      DARK_BLUE: 'Premium',
      AIRPORT: 'Indian Railways',
      UTILITY: 'Utility',
    };
    return labels[colorGroup];
  }
  const defaults: Record<ColorGroup, string> = {
    BROWN: 'Brown',
    LIGHT_BLUE: 'Sky Blue',
    PINK: 'Pink',
    ORANGE: 'Orange',
    RED: 'Red',
    YELLOW: 'Yellow',
    GREEN: 'Green',
    DARK_BLUE: 'Royal Blue',
    AIRPORT: 'Airport',
    UTILITY: 'Utility',
  };
  return defaults[colorGroup];
}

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
  { id: 'teal', name: 'Teal', color: '#14B8A6', icon: '♟️' },
  { id: 'coral', name: 'Coral Red', color: '#EF4444', icon: '♟️' },
  { id: 'gold', name: 'Golden', color: '#F59E0B', icon: '♟️' },
  { id: 'royal', name: 'Royal Blue', color: '#3B82F6', icon: '♟️' },
  { id: 'purple', name: 'Purple', color: '#8B5CF6', icon: '♟️' },
  { id: 'green', name: 'Emerald', color: '#22C55E', icon: '♟️' },
  { id: 'orange', name: 'Tangerine', color: '#F97316', icon: '♟️' },
  { id: 'pink', name: 'Magenta', color: '#EC4899', icon: '♟️' },
];
