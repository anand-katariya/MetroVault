import { ALL_CARDS, BOARD_MAPS } from '@metrovault/shared';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { createServerApp } from './app.js';

async function ensureDefaultSeedData(): Promise<void> {
  const existingRows = await prisma.boardMap
    .findMany({ select: { id: true } })
    .catch(() => []);
  const existingIds = new Set(existingRows.map((m) => m.id));
  const missingMaps = BOARD_MAPS.filter((m) => !existingIds.has(m.id));
  if (missingMaps.length === 0) return;

  for (const map of missingMaps) {
    await prisma.boardMap.upsert({
      where: { id: map.id },
      update: {},
      create: {
        id: map.id,
        slug: map.slug,
        name: map.name,
        description: map.description,
        themeColor: map.themeColor,
        difficulty: map.difficulty,
        spaceCount: map.spaceCount,
        isDefault: map.id === 'classic-world',
      },
    });
    for (const sp of map.spaces) {
      const bs = await prisma.boardSpace.upsert({
        where: { mapId_index: { mapId: map.id, index: sp.index } },
        update: {},
        create: {
          mapId: map.id,
          index: sp.index,
          name: sp.name,
          type: sp.type,
          subtitle: sp.subtitle ?? null,
          icon: sp.icon ?? null,
          taxAmount: sp.taxAmount ?? null,
          specialAction: sp.specialAction ?? null,
          specialAmount: sp.specialAmount ?? null,
        },
      });
      if (sp.property) {
        await prisma.property.upsert({
          where: { boardSpaceId: bs.id },
          update: {},
          create: {
            boardSpaceId: bs.id,
            price: sp.property.price,
            baseRent: sp.property.baseRent,
            rentWith1House: sp.property.rentWith1House ?? null,
            rentWith2Houses: sp.property.rentWith2Houses ?? null,
            rentWith3Houses: sp.property.rentWith3Houses ?? null,
            rentWith4Houses: sp.property.rentWith4Houses ?? null,
            rentWithHotel: sp.property.rentWithHotel ?? null,
            houseCost: sp.property.houseCost,
            hotelCost: sp.property.hotelCost,
            mortgageValue: sp.property.mortgageValue,
            colorGroup: sp.property.colorGroup,
            countryCode: sp.property.countryCode ?? null,
            countryName: sp.property.countryName ?? null,
          },
        });
      }
    }
  }

  for (const card of ALL_CARDS) {
    await prisma.deckCard.upsert({
      where: { id: card.id },
      update: {},
      create: {
        id: card.id,
        deck: card.deck,
        title: card.title,
        description: card.description,
        effectType: card.effectType,
        amount: card.amount ?? null,
        targetSpaceIndex: card.targetSpaceIndex ?? null,
        perHouseCost: card.perHouseCost ?? null,
        perHotelCost: card.perHotelCost ?? null,
      },
    });
  }
  logger.info('Bootstrapped default board maps and card decks');
}

async function main() {
  await ensureDefaultSeedData();
  const { server, close } = createServerApp();

  server.listen(env.PORT, () => {
    logger.info(`MetroVault server listening on port ${env.PORT}`, {
      env: env.NODE_ENV,
      clientUrl: env.CLIENT_URL,
    });
  });

  const shutdown = async () => {
    await close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  logger.error('Fatal server startup error', { error: String(err) });
  process.exit(1);
});
