import { Crown, Eye, Handshake, Lock, WifiOff } from 'lucide-react';
import {
  BoardMapConfig,
  calculatePlayerNetWorth,
  GameState,
} from '@metrovault/shared';

interface PlayerDashboardProps {
  gameState: GameState;
  map: BoardMapConfig;
  myPlayerId: string | null;
  onInspectPlayer: (playerId: string) => void;
  onTradeWithPlayer: (playerId: string) => void;
}

export function PlayerDashboard({
  gameState,
  map,
  myPlayerId,
  onInspectPlayer,
  onTradeWithPlayer,
}: PlayerDashboardProps) {
  const currentTurnId = gameState.playerOrder[gameState.currentTurnIndex];

  return (
    <div className="mv-panel rounded-2xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-sm font-bold text-white uppercase tracking-wider">
          Players ({gameState.playerOrder.length})
        </h2>
        <span className="text-[11px] text-[#AAA0BB]">Click to inspect</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
        {gameState.playerOrder.map((pid) => {
          const p = gameState.players[pid];
          if (!p) return null;
          const isTurn = pid === currentTurnId && gameState.phase !== 'GAME_OVER';
          const isMe = pid === myPlayerId;
          const propCount = Object.values(gameState.properties).filter(
            (prop) => prop.ownerId === pid
          ).length;
          const netWorth = calculatePlayerNetWorth(gameState, map, pid);

          return (
            <div
              key={pid}
              onClick={() => onInspectPlayer(pid)}
              className={`group cursor-pointer rounded-xl border p-2.5 transition-all ${
                p.isBankrupt
                  ? 'border-[#ED5B70]/20 bg-[#130F1D]/45 opacity-55'
                  : isTurn
                  ? 'border-[#8B70E8] bg-[#302448]/80 shadow-glow'
                  : 'border-[#8B70E8]/20 bg-[#130F1D]/75 hover:border-[#8B70E8]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white text-base"
                    style={{ backgroundColor: p.tokenColor }}
                  >
                    {p.avatar}
                    {isTurn && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#39C982] border-2 border-[#130F1D]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-sm font-bold text-white truncate">
                      <span className="truncate">{p.name}</span>
                      {isMe && (
                        <span className="rounded bg-[#6542C7]/40 px-1 py-0.2 text-[9px] text-[#E4DBFF]">
                          YOU
                        </span>
                      )}
                      {p.isHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                      {!p.isConnected && !p.isBot && (
                        <span title="Disconnected">
                          <WifiOff className="w-3 h-3 text-[#ED5B70] shrink-0" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#AAA0BB]">
                      <span>{propCount} props</span>
                      <span>•</span>
                      <span>NW ${netWorth}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`text-sm font-extrabold ${
                      p.isBankrupt ? 'text-[#ED5B70]' : 'text-[#39C982]'
                    }`}
                  >
                    {p.isBankrupt ? 'BANKRUPT' : `$${p.cash}`}
                  </div>
                  <div className="flex items-center justify-end gap-1 mt-0.5">
                    {p.inPrison && !p.isBankrupt && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
                        <Lock className="w-2.5 h-2.5" />
                        Prison
                      </span>
                    )}
                    {!p.isBankrupt && !isMe && gameState.phase !== 'GAME_OVER' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTradeWithPlayer(pid);
                        }}
                        title="Propose trade"
                        className="rounded bg-[#302448] hover:bg-[#6542C7] p-1 text-[#AAA0BB] hover:text-white"
                      >
                        <Handshake className="w-3 h-3" />
                      </button>
                    )}
                    <Eye className="w-3 h-3 text-[#AAA0BB] opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
