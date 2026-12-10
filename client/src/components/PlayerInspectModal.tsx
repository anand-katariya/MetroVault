import { X } from 'lucide-react';
import {
  BoardMapConfig,
  calculatePlayerNetWorth,
  GameState,
  getMapColorGroupHex,
} from '@metrovault/shared';
import { PlayerToken } from './PlayerToken';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="mv-panel w-full max-w-md rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <PlayerToken
              color={player.tokenColor}
              avatar={player.avatar}
              size="md"
              inPrison={player.inPrison}
            />
            <div>
              <h3 className="font-display text-lg font-bold text-white">{player.name}</h3>
              <div className="text-xs text-[#9D94B3]">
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
            className="rounded-lg p-1.5 text-[#9D94B3] hover:bg-[#2A223F] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#14101D] p-2.5 border border-[#352B50]">
            <div className="text-[10px] text-[#9D94B3]">Cash</div>
            <div className="text-sm font-bold text-[#39C982]">${player.cash}</div>
          </div>
          <div className="rounded-xl bg-[#14101D] p-2.5 border border-[#352B50]">
            <div className="text-[10px] text-[#9D94B3]">Net Worth</div>
            <div className="text-sm font-bold text-white">${netWorth}</div>
          </div>
          <div className="rounded-xl bg-[#14101D] p-2.5 border border-[#352B50]">
            <div className="text-[10px] text-[#9D94B3]">Release Passes</div>
            <div className="text-sm font-bold text-[#8E6FF7]">{player.releaseCards}</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#8E6FF7]">
            Owned Properties ({ownedProps.length})
          </div>
          {ownedProps.length === 0 ? (
            <div className="rounded-xl bg-[#14101D] p-4 text-center text-xs text-[#9D94B3]">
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
                    className="w-full flex items-center justify-between rounded-xl bg-[#14101D] hover:bg-[#2A223F] border border-[#352B50] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{
                          backgroundColor: getMapColorGroupHex(
                            map.id,
                            space.property.colorGroup
                          ),
                        }}
                      />
                      <span className="font-semibold text-white">{space.name}</span>
                      {prop.isMortgaged && (
                        <span className="rounded bg-amber-500/20 px-1 text-[10px] text-amber-300">
                          Mortgaged
                        </span>
                      )}
                    </div>
                    <div className="text-[#9D94B3]">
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
