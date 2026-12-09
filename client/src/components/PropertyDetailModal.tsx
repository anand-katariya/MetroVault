import { Building2, Hammer, Landmark, X } from 'lucide-react';
import {
  BoardMapConfig,
  canBuildOnSpace,
  canSellBuildingOnSpace,
  COLOR_GROUP_HEX,
  GameSettings,
  GameState,
  ownsFullColorGroup,
} from '@metrovault/shared';
import { CountryBadge } from './CountryBadge';
import { PropertyCityArt, SpecialSpaceBadge } from './Artwork';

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

  const accentHex = prop ? COLOR_GROUP_HEX[prop.colorGroup] : '#39BFA5';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#202B46]/45 p-3 sm:p-4 backdrop-blur-[2px]">
      <div className="mv-panel w-full max-w-md rounded-3xl overflow-hidden">
        <div className="h-3.5 w-full" style={{ backgroundColor: accentHex }} />

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                {prop?.countryCode ? (
                  <CountryBadge code={prop.countryCode} size="md" />
                ) : (
                  <SpecialSpaceBadge type={space.type} />
                )}
                <h3 className="font-display text-xl font-bold text-[#202B46]">{space.name}</h3>
              </div>
              <p className="text-xs font-semibold text-[#788095] mt-0.5">
                {prop?.countryName || space.subtitle || space.type.replace(/_/g, ' ')}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close property card"
              className="rounded-xl p-1.5 text-[#788095] hover:bg-[#F8F5EC] hover:text-[#202B46]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {prop && <PropertyCityArt accentColor={accentHex} />}

          {prop ? (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-[#F8F5EC] p-2.5 border border-[#E6DFCE]">
                  <div className="text-[10px] font-bold text-[#788095]">Price</div>
                  <div className="text-sm font-extrabold text-[#202B46]">${prop.price}</div>
                </div>
                <div className="rounded-2xl bg-[#F8F5EC] p-2.5 border border-[#E6DFCE]">
                  <div className="text-[10px] font-bold text-[#788095]">Mortgage</div>
                  <div className="text-sm font-extrabold text-[#202B46]">${prop.mortgageValue}</div>
                </div>
                <div className="rounded-2xl bg-[#F8F5EC] p-2.5 border border-[#E6DFCE]">
                  <div className="text-[10px] font-bold text-[#788095]">Owner</div>
                  <div className="text-xs font-extrabold text-[#1B7D6A] truncate">
                    {owner ? owner.name : 'Available'}
                  </div>
                </div>
              </div>

              {space.type === 'PROPERTY' && (
                <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#788095] font-semibold">
                      Base Rent{' '}
                      {hasFullSet && settings.doubleRentFullSet ? '(x2 Full Set!)' : ''}
                    </span>
                    <span className="font-extrabold text-[#202B46]">
                      $
                      {hasFullSet && settings.doubleRentFullSet
                        ? prop.baseRent * 2
                        : prop.baseRent}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#788095]">1 House</span>
                    <span className="font-bold text-[#202B46]">${prop.rentWith1House}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#788095]">2 Houses</span>
                    <span className="font-bold text-[#202B46]">${prop.rentWith2Houses}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#788095]">3 Houses</span>
                    <span className="font-bold text-[#202B46]">${prop.rentWith3Houses}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#788095]">4 Houses</span>
                    <span className="font-bold text-[#202B46]">${prop.rentWith4Houses}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#E0D9C8] pt-1.5">
                    <span className="text-[#1B7D6A] font-extrabold">Hotel</span>
                    <span className="font-extrabold text-[#1B7D6A]">${prop.rentWithHotel}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[#788095] pt-1">
                    <span>House / Hotel Cost</span>
                    <span className="font-bold">${prop.houseCost}</span>
                  </div>
                </div>
              )}

              {space.type === 'AIRPORT' && (
                <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3.5 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#788095]">1 Airport</span>
                    <span className="font-bold text-[#202B46]">$25</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#788095]">2 Airports</span>
                    <span className="font-bold text-[#202B46]">$50</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#788095]">3 Airports</span>
                    <span className="font-bold text-[#202B46]">$100</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#788095]">4 Airports</span>
                    <span className="font-extrabold text-[#1B7D6A]">$200</span>
                  </div>
                </div>
              )}

              {space.type === 'UTILITY' && (
                <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3.5 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#788095]">1 Utility Owned</span>
                    <span className="font-bold text-[#202B46]">4x Dice Roll</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#788095]">2 Utilities Owned</span>
                    <span className="font-extrabold text-[#1B7D6A]">10x Dice Roll</span>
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
                        className="btn btn-sm rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold gap-1"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        {owned?.houses === 4 ? 'Build Hotel' : 'Build House'}
                      </button>
                      <button
                        disabled={!sellCheck.ok}
                        onClick={() => onSellBuilding(spaceIndex)}
                        className="btn btn-sm rounded-xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-bold gap-1"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        Sell Building
                      </button>
                    </div>
                  )}

                  {!buildCheck.ok && 'reason' in buildCheck && buildCheck.reason && (
                    <div className="text-[11px] font-medium text-[#788095] text-center">
                      {buildCheck.reason}
                    </div>
                  )}

                  {settings.mortgageEnabled && (
                    <div className="pt-1">
                      {owned?.isMortgaged ? (
                        <button
                          onClick={() => onUnmortgage(spaceIndex)}
                          className="btn btn-sm w-full rounded-xl bg-[#FFC857] hover:bg-[#f2b940] border-none text-[#202B46] font-extrabold gap-1"
                        >
                          <Landmark className="w-3.5 h-3.5" />
                          Unmortgage (${Math.ceil(prop.mortgageValue * 1.1)})
                        </button>
                      ) : (
                        <button
                          onClick={() => onMortgage(spaceIndex)}
                          className="btn btn-sm w-full rounded-xl bg-[#FFF7E2] hover:bg-[#FFC857]/40 border border-[#FFC857] text-[#202B46] font-bold gap-1"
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
            <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-4 text-sm text-[#273047]">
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
