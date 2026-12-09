import { X } from 'lucide-react';
import {
  BoardMapConfig,
  calculatePlayerNetWorth,
  COLOR_GROUP_HEX,
  GameState,
} from '@metrovault/shared';

interface PlayerInspectModalProps {
  playerId: string | null;
  gameState: GameState;
  map: BoardMapConfig;
  onClose: () => void;
  onSelectSpace: (spaceIndex: number) => void;
}

export function PlayerInspectModal({
  playerId,
  gameState,
  map,
  onClose,
  onSelectSpace,
}: PlayerInspectModalProps) {
  if (!playerId) return null;
  const player = gameState.players[playerId];
  if (!player) return null;

  const ownedProps = Object.values(gameState.properties).filter(
    (p) => p.ownerId === playerId
  );
  const netWorth = calculatePlayerNetWorth(gameState, map, playerId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B46]/45 p-4 backdrop-blur-[2px]">
      <div className="mv-panel w-full max-w-md rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white text-xl shadow-token"
              style={{ backgroundColor: player.tokenColor }}
            >
              {player.avatar}
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-[#202B46]">{player.name}</h3>
              <div className="text-xs font-semibold text-[#788095]">
                {player.isBankrupt
                  ? 'Bankrupt'
                  : player.inPrison
                  ? 'Currently in Prison'
                  : `At ${map.spaces[player.position]?.name ?? 'Board'}`}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close player modal"
            className="rounded-xl p-1.5 text-[#788095] hover:bg-[#F8F5EC] hover:text-[#202B46]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-[#E9F9F5] p-2.5 border border-[#39BFA5]/35">
            <div className="text-[10px] font-bold text-[#788095]">Cash</div>
            <div className="text-sm font-extrabold text-[#1B7D6A]">${player.cash}</div>
          </div>
          <div className="rounded-2xl bg-[#F8F5EC] p-2.5 border border-[#E6DFCE]">
            <div className="text-[10px] font-bold text-[#788095]">Net Worth</div>
            <div className="text-sm font-extrabold text-[#202B46]">${netWorth}</div>
          </div>
          <div className="rounded-2xl bg-[#F3EFFE] p-2.5 border border-[#A994F5]/35">
            <div className="text-[10px] font-bold text-[#788095]">Release Passes</div>
            <div className="text-sm font-extrabold text-[#202B46]">{player.releaseCards}</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#202B46]">
            Owned Properties ({ownedProps.length})
          </div>
          {ownedProps.length === 0 ? (
            <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-4 text-center text-xs text-[#788095]">
              No properties owned yet.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto mv-scrollbar">
              {ownedProps.map((prop) => {
                const space = map.spaces[prop.spaceIndex];
                if (!space?.property) return null;
                return (
                  <button
                    key={prop.spaceIndex}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectSpace(prop.spaceIndex);
                    }}
                    className="w-full flex items-center justify-between rounded-2xl bg-[#F8F5EC] hover:bg-[#EDE8DA] border border-[#E6DFCE] px-3.5 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{
                          backgroundColor: COLOR_GROUP_HEX[space.property.colorGroup],
                        }}
                      />
                      <span className="font-bold text-[#202B46]">{space.name}</span>
                      {prop.isMortgaged && (
                        <span className="rounded bg-[#FFC857]/45 px-1.5 text-[10px] font-bold text-[#202B46]">
                          Mortgaged
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-[#788095]">
                      {prop.houses === 5
                        ? '🏨 Hotel'
                        : prop.houses > 0
                        ? `🏠 x${prop.houses}`
                        : `$${space.property.price}`}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
