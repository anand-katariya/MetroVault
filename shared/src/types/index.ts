export type GamePhase =
  | 'WAITING_FOR_PLAYERS'
  | 'STARTING'
  | 'ROLLING_DICE'
  | 'MOVING_PLAYER'
  | 'RESOLVING_LANDING'
  | 'BUYING_PROPERTY'
  | 'AUCTION'
  | 'MANAGING_PROPERTIES'
  | 'TRADING'
  | 'END_OF_TURN'
  | 'GAME_OVER';

export type BoardSpaceType =
  | 'START'
  | 'PROPERTY'
  | 'AIRPORT'
  | 'UTILITY'
  | 'TAX'
  | 'TREASURE'
  | 'SURPRISE'
  | 'PRISON'
  | 'GO_TO_PRISON'
  | 'VACATION'
  | 'SPECIAL_EVENT';

export type ColorGroup =
  | 'BROWN'
  | 'LIGHT_BLUE'
  | 'PINK'
  | 'ORANGE'
  | 'RED'
  | 'YELLOW'
  | 'GREEN'
  | 'DARK_BLUE'
  | 'AIRPORT'
  | 'UTILITY';

export interface PropertyConfig {
  price: number;
  baseRent: number;
  rentWith1House?: number;
  rentWith2Houses?: number;
  rentWith3Houses?: number;
  rentWith4Houses?: number;
  rentWithHotel?: number;
  houseCost: number;
  hotelCost: number;
  mortgageValue: number;
  colorGroup: ColorGroup;
  countryCode?: string;
  countryName?: string;
}

export interface BoardSpaceConfig {
  index: number;
  name: string;
  type: BoardSpaceType;
  subtitle?: string;
  icon?: string;
  taxAmount?: number;
  specialAction?: 'BANK_DIVIDEND' | 'GLOBAL_STIMULUS' | 'LUXURY_AUDIT' | 'TRANSIT_BOOST';
  specialAmount?: number;
  property?: PropertyConfig;
}

export interface BoardMapConfig {
  id: string;
  slug: string;
  name: string;
  description: string;
  themeColor: string;
  difficulty: 'Classic' | 'Strategic' | 'High-Stakes';
  spaceCount: number;
  spaces: BoardSpaceConfig[];
}

export interface GameSettings {
  maxPlayers: number; // 2..8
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
}

export interface PlayerTokenOption {
  id: string;
  name: string;
  color: string;
  icon: string;
}

export interface PlayerState {
  id: string;
  userId?: string | null;
  guestId?: string | null;
  name: string;
  avatar: string;
  token: string;
  tokenColor: string;
  isBot: boolean;
  isHost: boolean;
  isConnected: boolean;
  cash: number;
  position: number;
  inPrison: boolean;
  prisonTurns: number;
  releaseCards: number;
  isBankrupt: boolean;
  bankruptOrder?: number;
  doublesStreak: number;
  vacationSkipTurns?: number;
  turnOrder: number;
}

export interface OwnedPropertyState {
  spaceIndex: number;
  ownerId: string;
  houses: number; // 0-4 houses, 5 = hotel
  isMortgaged: boolean;
}

export type CardDeckType = 'TREASURE' | 'SURPRISE';

export type CardEffectType =
  | 'RECEIVE_MONEY'
  | 'PAY_MONEY'
  | 'MOVE_FORWARD'
  | 'MOVE_BACKWARD'
  | 'MOVE_TO_SPACE'
  | 'GO_TO_PRISON'
  | 'RELEASE_FROM_PRISON'
  | 'PAY_ALL_PLAYERS'
  | 'COLLECT_FROM_ALL_PLAYERS'
  | 'REPAIR_PROPERTIES';

export interface GameCard {
  id: string;
  deck: CardDeckType;
  title: string;
  description: string;
  effectType: CardEffectType;
  amount?: number;
  targetSpaceIndex?: number;
  perHouseCost?: number;
  perHotelCost?: number;
}

export interface DiceRollResult {
  die1: number;
  die2: number;
  total: number;
  isDoubles: boolean;
}

export interface AuctionState {
  id: string;
  spaceIndex: number;
  propertyName: string;
  startingPrice: number;
  highestBid: number;
  highestBidderId: string | null;
  highestBidderName: string | null;
  passedPlayerIds: string[];
  eligiblePlayerIds: string[];
  endsAt: number; // epoch ms
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

export interface TradeOfferItems {
  cash: number;
  propertyIndices: number[];
}

export interface TradeState {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  offer: TradeOfferItems;
  request: TradeOfferItems;
  status: 'PENDING' | 'COUNTERED' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
  fromConfirmed: boolean;
  toConfirmed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface GameEventLog {
  id: string;
  type: 'SYSTEM' | 'DICE' | 'PROPERTY' | 'RENT' | 'CARD' | 'TRADE' | 'AUCTION' | 'PRISON' | 'BANKRUPTCY' | 'VICTORY';
  message: string;
  playerId?: string;
  timestamp: number;
}

export interface PendingDebt {
  playerId: string;
  creditorId: string | null; // null = bank / vacation pool
  amount: number;
  reason: string;
  goesToVacationPool?: boolean;
}

export interface GameRankingEntry {
  playerId: string;
  name: string;
  avatar: string;
  tokenColor: string;
  rank: number;
  netWorth: number;
  cash: number;
  propertiesOwned: number;
  isBankrupt: boolean;
}

export interface GameState {
  roomId: string;
  roomCode: string;
  mapId: string;
  phase: GamePhase;
  round: number;
  currentTurnIndex: number;
  playerOrder: string[]; // array of playerIds
  players: Record<string, PlayerState>;
  properties: Record<number, OwnedPropertyState>; // keyed by spaceIndex
  vacationPool: number;
  lastDice: DiceRollResult | null;
  hasRolledThisTurn: boolean;
  pendingPurchaseSpaceIndex: number | null;
  pendingDebt: PendingDebt | null;
  activeAuction: AuctionState | null;
  activeTrades: TradeState[];
  lastDrawnCard: {
    card: GameCard;
    playerId: string;
    timestamp: number;
  } | null;
  treasureDeckOrder: string[];
  surpriseDeckOrder: string[];
  treasureDeckCursor: number;
  surpriseDeckCursor: number;
  logs: GameEventLog[];
  winnerId: string | null;
  rankings: GameRankingEntry[];
  startedAt: number | null;
  endedAt: number | null;
  processedActionIds: string[];
  version: number;
}

export interface ChatMessageDTO {
  id: string;
  roomId: string;
  senderId: string | null;
  senderName: string;
  senderAvatar: string;
  type: 'PLAYER' | 'SYSTEM' | 'TRADE' | 'GAME';
  content: string;
  createdAt: string;
}

export interface RoomSummaryDTO {
  id: string;
  code: string;
  hostPlayerId: string;
  status: 'LOBBY' | 'IN_GAME' | 'FINISHED';
  settings: GameSettings;
  players: PlayerState[];
  createdAt: string;
}

export interface AuthUserDTO {
  id: string;
  displayName: string;
  email?: string | null;
  avatar: string;
  isGuest: boolean;
}
