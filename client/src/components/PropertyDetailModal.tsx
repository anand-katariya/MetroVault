import { Building2, Hammer, Landmark, X } from 'lucide-react';
import {
  BoardMapConfig,
  canBuildOnSpace,
  canSellBuildingOnSpace,
  GameSettings,
  GameState,
  getMapColorGroupHex,
  ownsFullColorGroup,
} from '@metrovault/shared';
import { CountryBadge } from './CountryBadge';
import { PropertyCityArt, SpecialSpaceBadge } from './Artwork';
import { IndiaLandmarkArt, IndianRailwayIcon } from './IndiaArtwork';

interface PropertyDetailModalProps {
  spaceIndex: number | null;
  map: BoardMapConfig;
  gameState: GameState;
  settings: GameSettings;
  myPlayerId: string | null;
  onClose: () => void;
  onBuild: (spaceIndex: number) => void;
  onSellBuilding: (spaceIndex: number) => void;
  onMortgage: (spaceIndex: number) => void;
  onUnmortgage: (spaceIndex: number) => void;
}

export function PropertyDetailModal({
  spaceIndex,
  map,
  gameState,
  settings,
  myPlayerId,
  onClose,
  onBuild,
  onSellBuilding,
  onMortgage,
  onUnmortgage,
}: PropertyDetailModalProps) {
  if (spaceIndex === null) return null;
  const space = map.spaces[spaceIndex];
  if (!space) return null;

  const prop = space.property;
  const owned = gameState.properties[spaceIndex];
  const owner = owned ? gameState.players[owned.ownerId] : null;
  const isMyTurn = gameState.playerOrder[gameState.currentTurnIndex] === myPlayerId;
  const isOwner = Boolean(myPlayerId && owned?.ownerId === myPlayerId);

  const buildCheck =
    isOwner && isMyTurn
      ? canBuildOnSpace(gameState, map, settings, myPlayerId!, spaceIndex)
      : { ok: false };

  const sellCheck =
    isOwner && isMyTurn
      ? canSellBuildingOnSpace(gameState, map, settings, myPlayerId!, spaceIndex)
      : { ok: false };

  const hasFullSet =
    prop && owner
      ? ownsFullColorGroup(gameState, map, owner.id, prop.colorGroup)
      : false;

  const accentHex = prop ? getMapColorGroupHex(map.id, prop.colorGroup) : '#714BE4';
  const isIndia = map.id === 'india';
  const transitLabel = isIndia ? 'Station' : 'Airport';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm">
      <div className="mv-panel w-full max-w-md rounded-2xl overflow-hidden">
        <div className="h-3 w-full" style={{ backgroundColor: accentHex }} />

        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                {prop?.countryCode ? (
                  <CountryBadge code={prop.countryCode} size="md" />
                ) : isIndia && space.type === 'AIRPORT' ? (
                  <IndianRailwayIcon className="w-7 h-7" />
                ) : (
                  <SpecialSpaceBadge type={space.type} name={space.name} />
                )}
                <h3 className="font-display text-xl font-bold text-white">{space.name}</h3>
              </div>
              <p className="text-xs text-[#9D94B3] mt-0.5">
                {prop?.countryName || space.subtitle || space.type.replace(/_/g, ' ')}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close property card"
              className="rounded-lg p-1.5 text-[#9D94B3] hover:bg-[#2A223F] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {prop &&
            (isIndia ? (
              <IndiaLandmarkArt cityName={space.name} accentColor={accentHex} />
            ) : (
              <PropertyCityArt accentColor={accentHex} />
            ))}

          {prop ? (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#14101D] p-2.5 border border-[#352B50]">
                  <div className="text-[10px] text-[#9D94B3]">Price</div>
                  <div className="text-sm font-bold text-white">${prop.price}</div>
                </div>
                <div className="rounded-xl bg-[#14101D] p-2.5 border border-[#352B50]">
                  <div className="text-[10px] text-[#9D94B3]">Mortgage</div>
                  <div className="text-sm font-bold text-amber-300">${prop.mortgageValue}</div>
                </div>
                <div className="rounded-xl bg-[#14101D] p-2.5 border border-[#352B50]">
                  <div className="text-[10px] text-[#9D94B3]">Owner</div>
                  <div className="text-xs font-bold text-[#39C982] truncate">
                    {owner ? owner.name : 'Unowned'}
                  </div>
                </div>
              </div>

              {space.type === 'PROPERTY' && (
                <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">
                      Base Rent{' '}
                      {hasFullSet && settings.doubleRentFullSet ? '(x2 Full Set!)' : ''}
                    </span>
                    <span className="font-bold text-white">
                      $
                      {hasFullSet && settings.doubleRentFullSet
                        ? prop.baseRent * 2
                        : prop.baseRent}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">1 House</span>
                    <span className="text-white">${prop.rentWith1House}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">2 Houses</span>
                    <span className="text-white">${prop.rentWith2Houses}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">3 Houses</span>
                    <span className="text-white">${prop.rentWith3Houses}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">4 Houses</span>
                    <span className="text-white">${prop.rentWith4Houses}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#33294D] pt-1.5">
                    <span className="text-[#39C982] font-semibold">Hotel</span>
                    <span className="font-bold text-[#39C982]">${prop.rentWithHotel}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[#9D94B3] pt-1">
                    <span>House / Hotel Cost</span>
                    <span>${prop.houseCost}</span>
                  </div>
                </div>
              )}

              {space.type === 'AIRPORT' && (
                <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">1 {transitLabel}</span>
                    <span className="text-white">$25</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">2 {transitLabel}s</span>
                    <span className="text-white">$50</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">3 {transitLabel}s</span>
                    <span className="text-white">$100</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">4 {transitLabel}s</span>
                    <span className="text-[#39C982] font-bold">$200</span>
                  </div>
                </div>
              )}

              {space.type === 'UTILITY' && (
                <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">1 Utility Owned</span>
                    <span className="text-white">4x Dice Roll</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9D94B3]">2 Utilities Owned</span>
                    <span className="text-[#39C982] font-bold">10x Dice Roll</span>
                  </div>
                </div>
              )}

              {isOwner && isMyTurn && (
                <div className="space-y-2 pt-1">
                  {space.type === 'PROPERTY' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={!buildCheck.ok}
                        onClick={() => onBuild(spaceIndex)}
                        className="btn btn-sm rounded-xl bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-bold gap-1"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        {owned?.houses === 4 ? 'Build Hotel' : 'Build House'}
                      </button>
                      <button
                        disabled={!sellCheck.ok}
                        onClick={() => onSellBuilding(spaceIndex)}
                        className="btn btn-sm rounded-xl bg-[#2A223F] hover:bg-[#714BE4] border border-[#352B50] text-white gap-1"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        Sell Building
                      </button>
                    </div>
                  )}

                  {!buildCheck.ok && 'reason' in buildCheck && buildCheck.reason && (
                    <div className="text-[11px] text-[#9D94B3] text-center">
                      {buildCheck.reason}
                    </div>
                  )}

                  {settings.mortgageEnabled && (
                    <div className="pt-1">
                      {owned?.isMortgaged ? (
                        <button
                          onClick={() => onUnmortgage(spaceIndex)}
                          className="btn btn-sm w-full rounded-xl bg-amber-500 hover:bg-amber-400 border-none text-black font-bold gap-1"
                        >
                          <Landmark className="w-3.5 h-3.5" />
                          Unmortgage (${Math.ceil(prop.mortgageValue * 1.1)})
                        </button>
                      ) : (
                        <button
                          onClick={() => onMortgage(spaceIndex)}
                          className="btn btn-sm w-full rounded-xl bg-[#181326] hover:bg-amber-500/20 border border-amber-400/40 text-amber-300 gap-1"
                        >
                          <Landmark className="w-3.5 h-3.5" />
                          Mortgage for +${prop.mortgageValue}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-4 text-sm text-[#9D94B3]">
              {space.type === 'START' && 'Pass or land on Start to collect $200.'}
              {space.type === 'PRISON' &&
                'Just visiting unless sent here! Roll doubles, pay $50 bail, or use a release pass.'}
              {space.type === 'VACATION' &&
                (settings.vacationCash
                  ? `Collects all accumulated taxes and fines ($${gameState.vacationPool} currently in pool).`
                  : 'Take a break while others battle for properties.')}
              {space.type === 'GO_TO_PRISON' &&
                'Moves your token directly to Prison without collecting Start bonus.'}
              {space.type === 'TAX' && `Pay $${space.taxAmount} to the Bank / Vacation pool.`}
              {(space.type === 'TREASURE' || space.type === 'SURPRISE') &&
                `Draws a random ${space.type} card with immediate game effects.`}
              {space.type === 'SPECIAL_EVENT' &&
                `Special global event granting $${space.specialAmount ?? 100}!`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
