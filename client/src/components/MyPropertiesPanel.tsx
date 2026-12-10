import { Building2, Home, Landmark } from 'lucide-react';
import {
  BoardMapConfig,
  calculateRent,
  GameSettings,
  GameState,
  getMapColorGroupHex,
  getMapColorGroupLabel,
} from '@metrovault/shared';
import { CountryBadge } from './CountryBadge';
import { SpecialSpaceBadge } from './Artwork';
import { IndianRailwayIcon } from './IndiaArtwork';

interface MyPropertiesPanelProps {
  gameState: GameState;
  map: BoardMapConfig;
  settings: GameSettings;
  myPlayerId: string | null;
  onSelectSpace: (spaceIndex: number) => void;
}

export function MyPropertiesPanel({
  gameState,
  map,
  settings,
  myPlayerId,
  onSelectSpace,
}: MyPropertiesPanelProps) {
  const myOwned = myPlayerId
    ? Object.values(gameState.properties)
        .filter((p) => p.ownerId === myPlayerId)
        .sort((a, b) => a.spaceIndex - b.spaceIndex)
    : [];

  let totalHouses = 0;
  let totalHotels = 0;
  let totalValue = 0;

  for (const prop of myOwned) {
    const sp = map.spaces[prop.spaceIndex];
    if (!sp?.property) continue;
    totalValue += prop.isMortgaged ? sp.property.mortgageValue : sp.property.price;
    if (prop.houses === 5) {
      totalHotels += 1;
      totalValue += Math.floor(
        (4 * sp.property.houseCost + sp.property.hotelCost) * 0.5
      );
    } else if (prop.houses > 0) {
      totalHouses += prop.houses;
      totalValue += Math.floor(prop.houses * sp.property.houseCost * 0.5);
    }
  }

  return (
    <section
      aria-label="My Properties"
      className="mv-panel rounded-xl overflow-hidden flex flex-col"
    >
      {/* Overview Header */}
      <div className="border-b border-[#33294D] bg-[#261F38] px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#8E6FF7]" />
            <h2 className="font-display text-sm font-bold text-white">
              My Properties ({myOwned.length})
            </h2>
          </div>
          {myOwned.length > 0 && (
            <span className="rounded-lg bg-[#14101D] border border-[#352B50] px-2 py-0.5 text-[11px] font-bold text-[#39C982]">
              Value ${totalValue}
            </span>
          )}
        </div>

        {myOwned.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9D94B3]">
            <span className="inline-flex items-center gap-1 rounded bg-[#14101D] px-2 py-0.5">
              <Home className="w-3 h-3 text-[#39C982]" />
              {totalHouses} Houses
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-[#14101D] px-2 py-0.5">
              🏨 {totalHotels} Hotels
            </span>
          </div>
        )}
      </div>

      {/* Scrollable Property Cards */}
      <div className="p-2.5 space-y-2 max-h-72 overflow-y-auto mv-scrollbar bg-[#211B31]">
        {myOwned.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#352B50] bg-[#181326]/70 px-4 py-6 text-center text-xs text-[#9D94B3] leading-relaxed">
            You don't own any properties yet. Roll the dice and start building your empire!
          </div>
        ) : (
          myOwned.map((owned) => {
            const space = map.spaces[owned.spaceIndex];
            const prop = space?.property;
            if (!space || !prop) return null;

            const groupHex = getMapColorGroupHex(map.id, prop.colorGroup);
            const groupLabel = getMapColorGroupLabel(map.id, prop.colorGroup);
            const currentRent = calculateRent(
              gameState,
              map,
              settings,
              owned.spaceIndex,
              gameState.lastDice?.total ?? 7
            );

            return (
              <button
                key={owned.spaceIndex}
                type="button"
                onClick={() => onSelectSpace(owned.spaceIndex)}
                className={`w-full text-left rounded-xl overflow-hidden border transition-all shadow-tile hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8E6FF7] ${
                  owned.isMortgaged
                    ? 'bg-[#181326]/65 border-amber-500/35 opacity-75'
                    : 'bg-[#181326] border-[#352B50] hover:border-[#8E6FF7]/60'
                }`}
              >
                {/* Colored top border */}
                <div className="h-1.5 w-full" style={{ backgroundColor: groupHex }} />

                <div className="p-2.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {prop.countryCode ? (
                        <CountryBadge code={prop.countryCode} size="xs" />
                      ) : map.id === 'india' && space.type === 'AIRPORT' ? (
                        <IndianRailwayIcon className="w-4 h-4 shrink-0" />
                      ) : (
                        <SpecialSpaceBadge type={space.type} name={space.name} />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {space.name}
                        </div>
                        <div className="text-[10px] text-[#9D94B3] truncate">
                          {prop.countryName || space.subtitle || groupLabel}
                        </div>
                      </div>
                    </div>

                    {owned.isMortgaged ? (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-300 shrink-0">
                        <Landmark className="w-2.5 h-2.5" />
                        MORTGAGED
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white shrink-0"
                        style={{ backgroundColor: `${groupHex}33`, border: `1px solid ${groupHex}66` }}
                      >
                        {groupLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[#2A223F] text-[11px]">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[#9D94B3]">
                        Price <strong className="text-white">${prop.price}</strong>
                      </span>
                      <span className="text-[#9D94B3]">
                        Rent{' '}
                        <strong
                          className={owned.isMortgaged ? 'text-amber-300' : 'text-[#39C982]'}
                        >
                          {space.type === 'UTILITY' && !owned.isMortgaged
                            ? `${currentRent} (${prop.baseRent}x+)`
                            : `$${currentRent}`}
                        </strong>
                      </span>
                    </div>

                    {/* Visual House / Hotel indicators */}
                    <div className="flex items-center gap-0.5">
                      {owned.houses === 5 ? (
                        <span
                          title="Hotel"
                          className="rounded bg-[#DE7448]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#FF9B7D]"
                        >
                          🏨 Hotel
                        </span>
                      ) : owned.houses > 0 ? (
                        <span
                          title={`${owned.houses} Houses`}
                          className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#39C982]"
                        >
                          {Array.from({ length: owned.houses }).map((_, idx) => (
                            <span key={idx}>🏠</span>
                          ))}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
