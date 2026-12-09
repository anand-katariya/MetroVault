import { PrismaClient } from '@prisma/client';
import { ALL_CARDS, BOARD_MAPS } from '@metrovault/shared';

const prisma = new PrismaClient();

export async function seedDatabase(client: PrismaClient = prisma): Promise<void> {
  for (const map of BOARD_MAPS) {
    await client.boardMap.upsert({
      where: { id: map.id },
      update: {
        slug: map.slug,
        name: map.name,
        description: map.description,
        themeColor: map.themeColor,
        difficulty: map.difficulty,
        spaceCount: map.spaceCount,
        isDefault: map.id === 'classic-world',
      },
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
      const boardSpace = await client.boardSpace.upsert({
        where: {
          mapId_index: {
            mapId: map.id,
            index: sp.index,
          },
        },
        update: {
          name: sp.name,
          type: sp.type,
          subtitle: sp.subtitle ?? null,
          icon: sp.icon ?? null,
          taxAmount: sp.taxAmount ?? null,
          specialAction: sp.specialAction ?? null,
          specialAmount: sp.specialAmount ?? null,
        },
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
        await client.property.upsert({
          where: { boardSpaceId: boardSpace.id },
          update: {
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
          create: {
            boardSpaceId: boardSpace.id,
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
    await client.deckCard.upsert({
      where: { id: card.id },
      update: {
        deck: card.deck,
        title: card.title,
        description: card.description,
        effectType: card.effectType,
        amount: card.amount ?? null,
        targetSpaceIndex: card.targetSpaceIndex ?? null,
        perHouseCost: card.perHouseCost ?? null,
        perHotelCost: card.perHotelCost ?? null,
        isActive: true,
      },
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
        isActive: true,
      },
    });
  }
}

const isMain = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');
if (isMain) {
  seedDatabase()
    .then(() => {
      console.log(`Seeded ${BOARD_MAPS.length} board maps and ${ALL_CARDS.length} deck cards.`);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
