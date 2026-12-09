import { BoardMapConfig, BoardSpaceConfig, ColorGroup } from '../types/index.js';

function city(
  index: number,
  name: string,
  colorGroup: ColorGroup,
  countryCode: string,
  countryName: string,
  price: number,
  baseRent: number,
  houseCost: number,
  rentScale: [number, number, number, number, number]
): BoardSpaceConfig {
  return {
    index,
    name,
    type: 'PROPERTY',
    subtitle: countryName,
    property: {
      price,
      baseRent,
      rentWith1House: rentScale[0],
      rentWith2Houses: rentScale[1],
      rentWith3Houses: rentScale[2],
      rentWith4Houses: rentScale[3],
      rentWithHotel: rentScale[4],
      houseCost,
      hotelCost: houseCost,
      mortgageValue: Math.floor(price / 2),
      colorGroup,
      countryCode,
      countryName,
    },
  };
}

function airport(index: number, name: string, subtitle: string): BoardSpaceConfig {
  return {
    index,
    name,
    type: 'AIRPORT',
    subtitle,
    icon: '✈️',
    property: {
      price: 200,
      baseRent: 25,
      houseCost: 0,
      hotelCost: 0,
      mortgageValue: 100,
      colorGroup: 'AIRPORT',
    },
  };
}

function utility(index: number, name: string, icon: string): BoardSpaceConfig {
  return {
    index,
    name,
    type: 'UTILITY',
    subtitle: 'Public Utility',
    icon,
    property: {
      price: 150,
      baseRent: 4, // multiplier * dice total (4x for 1, 10x for 2)
      houseCost: 0,
      hotelCost: 0,
      mortgageValue: 75,
      colorGroup: 'UTILITY',
    },
  };
}

export const CLASSIC_WORLD_MAP: BoardMapConfig = {
  id: 'classic-world',
  slug: 'classic-world',
  name: 'Classic World',
  description:
    'A balanced global tour spanning Brazil, Israel, India, Italy, the United States, the UK, Japan, France, and China with international airports and utilities.',
  themeColor: '#6542C7',
  difficulty: 'Classic',
  spaceCount: 40,
  spaces: [
    { index: 0, name: 'Start', type: 'START', subtitle: 'Collect $200', icon: '🏁' },
    city(1, 'Salvador', 'BROWN', 'BR', 'Brazil', 60, 4, 50, [14, 40, 100, 180, 280]),
    { index: 2, name: 'Treasure', type: 'TREASURE', subtitle: 'Draw Card', icon: '💎' },
    city(3, 'Rio de Janeiro', 'BROWN', 'BR', 'Brazil', 80, 6, 50, [22, 65, 160, 280, 420]),
    { index: 4, name: 'Income Tax', type: 'TAX', subtitle: 'Pay $200', taxAmount: 200, icon: '🧾' },
    airport(5, 'GRU Airport', 'São Paulo Hub'),
    city(6, 'Tel Aviv', 'LIGHT_BLUE', 'IL', 'Israel', 100, 8, 50, [30, 90, 240, 380, 540]),
    { index: 7, name: 'Surprise', type: 'SURPRISE', subtitle: 'Draw Card', icon: '⚡' },
    city(8, 'Haifa', 'LIGHT_BLUE', 'IL', 'Israel', 100, 8, 50, [30, 90, 240, 380, 540]),
    city(9, 'Jerusalem', 'LIGHT_BLUE', 'IL', 'Israel', 120, 10, 50, [40, 110, 280, 440, 600]),

    { index: 10, name: 'Prison', type: 'PRISON', subtitle: 'Just Visiting', icon: '🔒' },
    city(11, 'Mumbai', 'PINK', 'IN', 'India', 140, 12, 100, [50, 150, 420, 600, 750]),
    utility(12, 'Gas Company', '🔥'),
    city(13, 'New Delhi', 'PINK', 'IN', 'India', 140, 12, 100, [50, 150, 420, 600, 750]),
    city(14, 'Venice', 'PINK', 'IT', 'Italy', 160, 14, 100, [60, 180, 480, 680, 860]),
    airport(15, 'DXB Airport', 'Global Transit'),
    city(16, 'Milan', 'ORANGE', 'IT', 'Italy', 180, 16, 100, [70, 200, 520, 720, 920]),
    { index: 17, name: 'Treasure', type: 'TREASURE', subtitle: 'Draw Card', icon: '💎' },
    city(18, 'Rome', 'ORANGE', 'IT', 'Italy', 180, 16, 100, [70, 200, 520, 720, 920]),
    city(19, 'New York', 'ORANGE', 'US', 'USA', 200, 18, 100, [85, 225, 580, 800, 1000]),

    { index: 20, name: 'Vacation', type: 'VACATION', subtitle: 'Collect Pool', icon: '🏖️' },
    city(21, 'San Francisco', 'RED', 'US', 'USA', 220, 20, 150, [95, 250, 660, 860, 1050]),
    { index: 22, name: 'Surprise', type: 'SURPRISE', subtitle: 'Draw Card', icon: '⚡' },
    city(23, 'Los Angeles', 'RED', 'US', 'USA', 220, 20, 150, [95, 250, 660, 860, 1050]),
    city(24, 'London', 'RED', 'GB', 'UK', 240, 22, 150, [105, 285, 720, 920, 1120]),
    airport(25, 'LHR Airport', 'Atlantic Hub'),
    city(26, 'Manchester', 'YELLOW', 'GB', 'UK', 260, 24, 150, [115, 320, 780, 980, 1180]),
    city(27, 'Tokyo', 'YELLOW', 'JP', 'Japan', 260, 24, 150, [115, 320, 780, 980, 1180]),
    utility(28, 'Water Company', '💧'),
    city(29, 'Yokohama', 'YELLOW', 'JP', 'Japan', 280, 26, 150, [125, 350, 840, 1040, 1240]),

    { index: 30, name: 'Go to Prison', type: 'GO_TO_PRISON', subtitle: 'Locked Up', icon: '🚨' },
    city(31, 'Paris', 'GREEN', 'FR', 'France', 300, 28, 200, [135, 380, 880, 1100, 1300]),
    city(32, 'Toulouse', 'GREEN', 'FR', 'France', 300, 28, 200, [135, 380, 880, 1100, 1300]),
    {
      index: 33,
      name: 'Market Surge',
      type: 'SPECIAL_EVENT',
      subtitle: 'Bank Dividend +$100',
      icon: '📈',
      specialAction: 'BANK_DIVIDEND',
      specialAmount: 100,
    },
    city(34, 'Beijing', 'GREEN', 'CN', 'China', 320, 30, 200, [150, 420, 940, 1180, 1380]),
    airport(35, 'HND Airport', 'Pacific Hub'),
    {
      index: 36,
      name: 'Global Summit',
      type: 'SPECIAL_EVENT',
      subtitle: 'Stimulus +$75',
      icon: '🌐',
      specialAction: 'GLOBAL_STIMULUS',
      specialAmount: 75,
    },
    city(37, 'Shanghai', 'DARK_BLUE', 'CN', 'China', 360, 38, 200, [180, 500, 1100, 1340, 1600]),
    { index: 38, name: 'Luxury Tax', type: 'TAX', subtitle: 'Pay $100', taxAmount: 100, icon: '👑' },
    city(39, 'Shenzhen', 'DARK_BLUE', 'CN', 'China', 400, 50, 200, [210, 600, 1350, 1650, 2000]),
  ],
};

export const GRAND_EUROPE_MAP: BoardMapConfig = {
  id: 'grand-europe',
  slug: 'grand-europe',
  name: 'Grand Europe',
  description:
    'High-tempo European rail and city-estate tour featuring Bologna, Venice, Milan, Rome, Birmingham, Liverpool, Manchester, London, Toulouse, and Paris.',
  themeColor: '#39C982',
  difficulty: 'Strategic',
  spaceCount: 40,
  spaces: [
    { index: 0, name: 'Start', type: 'START', subtitle: 'Collect $200', icon: '🏁' },
    city(1, 'Lisbon', 'BROWN', 'PT', 'Portugal', 60, 4, 50, [16, 44, 110, 190, 300]),
    { index: 2, name: 'Treasure', type: 'TREASURE', subtitle: 'Draw Card', icon: '💎' },
    city(3, 'Porto', 'BROWN', 'PT', 'Portugal', 80, 6, 50, [24, 68, 170, 290, 430]),
    { index: 4, name: 'VAT Levy', type: 'TAX', subtitle: 'Pay $180', taxAmount: 180, icon: '🧾' },
    airport(5, 'MAD Terminal', 'Iberia Rail & Air'),
    city(6, 'Bologna', 'LIGHT_BLUE', 'IT', 'Italy', 100, 8, 50, [32, 95, 250, 390, 550]),
    { index: 7, name: 'Surprise', type: 'SURPRISE', subtitle: 'Draw Card', icon: '⚡' },
    city(8, 'Venice', 'LIGHT_BLUE', 'IT', 'Italy', 110, 9, 50, [36, 100, 260, 410, 570]),
    city(9, 'Milan', 'LIGHT_BLUE', 'IT', 'Italy', 120, 10, 50, [40, 115, 290, 450, 610]),

    { index: 10, name: 'Prison', type: 'PRISON', subtitle: 'Just Visiting', icon: '🔒' },
    city(11, 'Rome', 'PINK', 'IT', 'Italy', 140, 12, 100, [52, 155, 430, 610, 760]),
    utility(12, 'EuroGrid Power', '⚡'),
    city(13, 'Lyon', 'PINK', 'FR', 'France', 150, 13, 100, [56, 165, 450, 640, 800]),
    city(14, 'Toulouse', 'PINK', 'FR', 'France', 160, 14, 100, [62, 185, 490, 690, 870]),
    airport(15, 'CDG Terminal', 'Paris Hub'),
    city(16, 'Birmingham', 'ORANGE', 'GB', 'UK', 180, 16, 100, [72, 205, 530, 730, 930]),
    { index: 17, name: 'Treasure', type: 'TREASURE', subtitle: 'Draw Card', icon: '💎' },
    city(18, 'Liverpool', 'ORANGE', 'GB', 'UK', 190, 17, 100, [78, 215, 550, 760, 960]),
    city(19, 'Manchester', 'ORANGE', 'GB', 'UK', 200, 18, 100, [85, 230, 590, 810, 1010]),

    { index: 20, name: 'Vacation', type: 'VACATION', subtitle: 'Collect Pool', icon: '🏖️' },
    city(21, 'Amsterdam', 'RED', 'NL', 'Netherlands', 220, 20, 150, [95, 255, 670, 870, 1060]),
    { index: 22, name: 'Surprise', type: 'SURPRISE', subtitle: 'Draw Card', icon: '⚡' },
    city(23, 'Berlin', 'RED', 'DE', 'Germany', 230, 21, 150, [100, 270, 690, 900, 1090]),
    city(24, 'Munich', 'RED', 'DE', 'Germany', 240, 22, 150, [105, 285, 720, 920, 1120]),
    airport(25, 'FRA Terminal', 'Central Europe'),
    city(26, 'Vienna', 'YELLOW', 'AT', 'Austria', 260, 24, 150, [115, 320, 780, 980, 1180]),
    city(27, 'Stockholm', 'YELLOW', 'SE', 'Sweden', 270, 25, 150, [120, 335, 810, 1010, 1210]),
    utility(28, 'Alpine Water', '💧'),
    city(29, 'Zurich', 'YELLOW', 'CH', 'Switzerland', 290, 27, 150, [130, 365, 860, 1070, 1270]),

    { index: 30, name: 'Go to Prison', type: 'GO_TO_PRISON', subtitle: 'Locked Up', icon: '🚨' },
    city(31, 'Madrid', 'GREEN', 'ES', 'Spain', 300, 28, 200, [135, 380, 880, 1100, 1300]),
    city(32, 'Barcelona', 'GREEN', 'ES', 'Spain', 310, 29, 200, [142, 400, 910, 1140, 1340]),
    {
      index: 33,
      name: 'EU Innovation Grant',
      type: 'SPECIAL_EVENT',
      subtitle: 'Grant +$120',
      icon: '🏛️',
      specialAction: 'BANK_DIVIDEND',
      specialAmount: 120,
    },
    city(34, 'Geneva', 'GREEN', 'CH', 'Switzerland', 330, 32, 200, [155, 440, 980, 1220, 1440]),
    airport(35, 'LHR Terminal', 'Thames Gateway'),
    {
      index: 36,
      name: 'Rail Rebate',
      type: 'SPECIAL_EVENT',
      subtitle: 'Bonus +$80',
      icon: '🚄',
      specialAction: 'GLOBAL_STIMULUS',
      specialAmount: 80,
    },
    city(37, 'Paris', 'DARK_BLUE', 'FR', 'France', 370, 40, 200, [190, 520, 1150, 1400, 1680]),
    { index: 38, name: 'Estate Tax', type: 'TAX', subtitle: 'Pay $120', taxAmount: 120, icon: '👑' },
    city(39, 'London', 'DARK_BLUE', 'GB', 'UK', 420, 55, 200, [225, 640, 1420, 1720, 2100]),
  ],
};

export const NEON_PACIFIC_MAP: BoardMapConfig = {
  id: 'neon-pacific',
  slug: 'neon-pacific',
  name: 'Neon Pacific',
  description:
    'High-stakes Pacific Rim tech & finance circuit featuring Tokyo, Yokohama, Shanghai, Beijing, Shenzhen, Singapore, Seoul, San Francisco, and Los Angeles.',
  themeColor: '#38BDF8',
  difficulty: 'High-Stakes',
  spaceCount: 40,
  spaces: [
    { index: 0, name: 'Start', type: 'START', subtitle: 'Collect $200', icon: '🏁' },
    city(1, 'Manila', 'BROWN', 'PH', 'Philippines', 70, 5, 50, [18, 50, 120, 210, 320]),
    { index: 2, name: 'Treasure', type: 'TREASURE', subtitle: 'Draw Card', icon: '💎' },
    city(3, 'Bangkok', 'BROWN', 'TH', 'Thailand', 90, 7, 50, [26, 72, 180, 310, 450]),
    { index: 4, name: 'Port Tariff', type: 'TAX', subtitle: 'Pay $220', taxAmount: 220, icon: '🧾' },
    airport(5, 'SFO Hub', 'Bay Terminal'),
    city(6, 'Osaka', 'LIGHT_BLUE', 'JP', 'Japan', 110, 9, 50, [35, 100, 260, 400, 560]),
    { index: 7, name: 'Surprise', type: 'SURPRISE', subtitle: 'Draw Card', icon: '⚡' },
    city(8, 'Yokohama', 'LIGHT_BLUE', 'JP', 'Japan', 120, 10, 50, [40, 110, 280, 440, 600]),
    city(9, 'Kyoto', 'LIGHT_BLUE', 'JP', 'Japan', 130, 11, 50, [45, 125, 310, 480, 640]),

    { index: 10, name: 'Prison', type: 'PRISON', subtitle: 'Just Visiting', icon: '🔒' },
    city(11, 'Busan', 'PINK', 'KR', 'South Korea', 150, 13, 100, [56, 165, 450, 640, 800]),
    utility(12, 'Pacific Fiber', '🌐'),
    city(13, 'Seoul', 'PINK', 'KR', 'South Korea', 170, 15, 100, [65, 190, 500, 700, 890]),
    city(14, 'Taipei', 'PINK', 'TW', 'Taiwan', 170, 15, 100, [65, 190, 500, 700, 890]),
    airport(15, 'ICN Hub', 'Incheon Skyport'),
    city(16, 'Vancouver', 'ORANGE', 'CA', 'Canada', 190, 17, 100, [78, 215, 550, 760, 960]),
    { index: 17, name: 'Treasure', type: 'TREASURE', subtitle: 'Draw Card', icon: '💎' },
    city(18, 'Seattle', 'ORANGE', 'US', 'USA', 200, 18, 100, [85, 230, 590, 810, 1010]),
    city(19, 'Los Angeles', 'ORANGE', 'US', 'USA', 210, 19, 100, [90, 245, 620, 840, 1040]),

    { index: 20, name: 'Vacation', type: 'VACATION', subtitle: 'Collect Pool', icon: '🏖️' },
    city(21, 'San Francisco', 'RED', 'US', 'USA', 240, 22, 150, [105, 285, 720, 920, 1120]),
    { index: 22, name: 'Surprise', type: 'SURPRISE', subtitle: 'Draw Card', icon: '⚡' },
    city(23, 'Melbourne', 'RED', 'AU', 'Australia', 240, 22, 150, [105, 285, 720, 920, 1120]),
    city(24, 'Sydney', 'RED', 'AU', 'Australia', 260, 24, 150, [115, 320, 780, 980, 1180]),
    airport(25, 'SIN Hub', 'Changi Terminal'),
    city(26, 'Shenzhen', 'YELLOW', 'CN', 'China', 280, 26, 150, [125, 350, 840, 1040, 1240]),
    city(27, 'Beijing', 'YELLOW', 'CN', 'China', 280, 26, 150, [125, 350, 840, 1040, 1240]),
    utility(28, 'Geothermal Grid', '🔋'),
    city(29, 'Shanghai', 'YELLOW', 'CN', 'China', 300, 28, 150, [135, 380, 880, 1100, 1300]),

    { index: 30, name: 'Go to Prison', type: 'GO_TO_PRISON', subtitle: 'Locked Up', icon: '🚨' },
    city(31, 'Hong Kong', 'GREEN', 'HK', 'Hong Kong', 320, 30, 200, [150, 420, 940, 1180, 1380]),
    city(32, 'Singapore', 'GREEN', 'SG', 'Singapore', 340, 34, 200, [165, 460, 1020, 1260, 1480]),
    {
      index: 33,
      name: 'Tech IPO Windfall',
      type: 'SPECIAL_EVENT',
      subtitle: 'Windfall +$150',
      icon: '🚀',
      specialAction: 'BANK_DIVIDEND',
      specialAmount: 150,
    },
    city(34, 'Tokyo', 'GREEN', 'JP', 'Japan', 350, 36, 200, [175, 480, 1060, 1300, 1540]),
    airport(35, 'NRT Hub', 'Narita Express'),
    {
      index: 36,
      name: 'Trade Corridor',
      type: 'SPECIAL_EVENT',
      subtitle: 'Dividend +$100',
      icon: '🚢',
      specialAction: 'GLOBAL_STIMULUS',
      specialAmount: 100,
    },
    city(37, 'Silicon Valley', 'DARK_BLUE', 'US', 'USA', 380, 44, 200, [200, 550, 1220, 1480, 1780]),
    { index: 38, name: 'Wealth Surtax', type: 'TAX', subtitle: 'Pay $150', taxAmount: 150, icon: '👑' },
    city(39, 'Marina Bay', 'DARK_BLUE', 'SG', 'Singapore', 440, 60, 200, [240, 680, 1500, 1850, 2250]),
  ],
};

export const BOARD_MAPS: BoardMapConfig[] = [
  CLASSIC_WORLD_MAP,
  GRAND_EUROPE_MAP,
  NEON_PACIFIC_MAP,
];

export const BOARD_MAPS_BY_ID: Record<string, BoardMapConfig> = Object.fromEntries(
  BOARD_MAPS.map((m) => [m.id, m])
);

export function getBoardMap(mapId: string): BoardMapConfig {
  return BOARD_MAPS_BY_ID[mapId] ?? CLASSIC_WORLD_MAP;
}
