import { motion, useReducedMotion } from 'framer-motion';
import { Crown, Lock, WifiOff } from 'lucide-react';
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
}: PlayerDashboardProps) {
  const prefersReduced = useReducedMotion();
  const currentTurnId = gameState.playerOrder[gameState.currentTurnIndex];

  return (
    <div className="mv-panel rounded-xl p-2 space-y-1">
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
            title={`Net worth: $${netWorth} • ${propCount} properties`}
            className={`group cursor-pointer rounded-lg border px-2.5 py-2 transition-all flex items-center justify-between gap-2 ${
              p.isBankrupt
                ? 'border-[#DE7448]/25 bg-[#181326]/45 opacity-55'
                : isTurn
                ? 'border-[#8E6FF7] bg-[#2D2347] shadow-glow'
                : 'border-transparent bg-[#1A1528]/70 hover:border-[#352B50] hover:bg-[#261F38]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/80 text-sm shadow"
                style={{ backgroundColor: p.tokenColor }}
              >
                {p.avatar}
                {isTurn && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#39C982] border border-[#14101D]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-white truncate">
                  <span className="truncate">{p.name}</span>
                  {p.isHost && <Crown className="w-3 h-3 text-[#FFC857] shrink-0" />}
                  {isMe && (
                    <span className="rounded bg-[#714BE4]/45 px-1 text-[9px] text-[#E8E1FF]">
                      YOU
                    </span>
                  )}
                  {p.inPrison && !p.isBankrupt && (
                    <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                  )}
                  {!p.isConnected && !p.isBot && (
                    <WifiOff className="w-3 h-3 text-[#DE7448] shrink-0" />
                  )}
                </div>
              </div>
            </div>

            <motion.div
              key={p.cash}
              initial={prefersReduced ? false : { scale: 1.12 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`text-xs font-extrabold shrink-0 ${
                p.isBankrupt ? 'text-[#DE7448]' : 'text-white'
              }`}
            >
              {p.isBankrupt ? 'OUT' : `$${p.cash}`}
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}
