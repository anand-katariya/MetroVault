import { motion, useReducedMotion } from 'framer-motion';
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
  const prefersReduced = useReducedMotion();
  const currentTurnId = gameState.playerOrder[gameState.currentTurnIndex];

  return (
    <div className="mv-panel rounded-3xl p-4 space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-sm font-bold text-[#202B46] uppercase tracking-wider">
          Players ({gameState.playerOrder.length})
        </h2>
        <span className="text-[11px] font-semibold text-[#788095]">Tap to inspect</span>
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
              className={`group cursor-pointer rounded-2xl border p-2.5 transition-all ${
                p.isBankrupt
                  ? 'border-[#FF806B]/30 bg-[#FFF5F3] opacity-60'
                  : isTurn
                  ? 'border-[#39BFA5] bg-[#E9F9F5] shadow-sm'
                  : 'border-[#E6DFCE] bg-[#F8F5EC] hover:border-[#202B46]/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white text-base shadow-token"
                    style={{ backgroundColor: p.tokenColor }}
                  >
                    {p.avatar}
                    {isTurn && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#39BFA5] border-2 border-white" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-sm font-bold text-[#202B46] truncate">
                      <span className="truncate">{p.name}</span>
                      {isMe && (
                        <span className="rounded-md bg-[#202B46] px-1.5 py-0.2 text-[9px] font-extrabold text-white">
                          YOU
                        </span>
                      )}
                      {p.isHost && <Crown className="w-3.5 h-3.5 text-[#FFC857] shrink-0" />}
                      {!p.isConnected && !p.isBot && (
                        <span title="Disconnected">
                          <WifiOff className="w-3 h-3 text-[#FF806B] shrink-0" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#788095]">
                      <span>{propCount} props</span>
                      <span>•</span>
                      <span>NW ${netWorth}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <motion.div
                    key={p.cash}
                    initial={prefersReduced ? false : { scale: 1.12 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.2 }}
                    className={`text-sm font-extrabold ${
                      p.isBankrupt ? 'text-[#FF806B]' : 'text-[#1B7D6A]'
                    }`}
                  >
                    {p.isBankrupt ? 'BANKRUPT' : `$${p.cash}`}
                  </motion.div>
                  <div className="flex items-center justify-end gap-1 mt-0.5">
                    {p.inPrison && !p.isBankrupt && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFC857]/40 px-1.5 py-0.5 text-[9px] font-extrabold text-[#202B46]">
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
                        className="rounded-lg bg-[#FFFFFF] border border-[#E0D9C8] hover:border-[#39BFA5] p-1 text-[#788095] hover:text-[#202B46]"
                      >
                        <Handshake className="w-3 h-3" />
                      </button>
                    )}
                    <Eye className="w-3 h-3 text-[#788095] opacity-0 group-hover:opacity-100 transition-opacity" />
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
