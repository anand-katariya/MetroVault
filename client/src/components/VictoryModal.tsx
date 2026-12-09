import { RotateCcw, Trophy, ArrowLeft } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import type { GameState } from '@metrovault/shared';

interface VictoryModalProps {
  gameState: GameState;
  isHost: boolean;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

export function VictoryModal({
  gameState,
  isHost,
  onPlayAgain,
  onReturnToLobby,
}: VictoryModalProps) {
  const prefersReduced = useReducedMotion();
  if (gameState.phase !== 'GAME_OVER') return null;

  const winner = gameState.winnerId ? gameState.players[gameState.winnerId] : null;
  const durationSec =
    gameState.startedAt && gameState.endedAt
      ? Math.max(1, Math.round((gameState.endedAt - gameState.startedAt) / 1000))
      : 0;
  const minutes = Math.floor(durationSec / 60);
  const seconds = durationSec % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B46]/55 p-4 backdrop-blur-sm">
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="mv-panel w-full max-w-lg rounded-3xl p-6 sm:p-7 space-y-5 border-2 border-[#FFC857]"
      >
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFC857]/30 border border-[#FFC857] text-[#202B46]">
            <Trophy className="w-8 h-8" />
          </div>
          <div className="text-xs font-extrabold uppercase tracking-widest text-[#39BFA5]">
            Match Complete
          </div>
          <h2 className="font-display text-3xl font-bold text-[#202B46]">
            {winner ? `${winner.avatar} ${winner.name} Wins!` : 'Game Over'}
          </h2>
          <p className="text-xs font-semibold text-[#788095]">
            Duration: {minutes}m {seconds}s • {gameState.round} Rounds
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#202B46]">
            Final Rankings
          </div>
          {gameState.rankings.map((r) => (
            <div
              key={r.playerId}
              className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 border ${
                r.rank === 1
                  ? 'bg-[#E9F9F5] border-[#39BFA5]'
                  : 'bg-[#F8F5EC] border-[#E6DFCE]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="font-display text-sm font-bold text-[#202B46] w-5">
                  #{r.rank}
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-sm shadow-sm"
                  style={{ backgroundColor: r.tokenColor }}
                >
                  {r.avatar}
                </span>
                <div>
                  <div className="text-sm font-bold text-[#202B46]">{r.name}</div>
                  <div className="text-[11px] text-[#788095]">
                    {r.propertiesOwned} properties • Cash ${r.cash}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-extrabold text-[#202B46]">${r.netWorth}</div>
                <div className="text-[10px] font-semibold text-[#788095]">
                  {r.isBankrupt ? 'Bankrupt' : 'Net Worth'}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          {isHost && (
            <button
              onClick={onPlayAgain}
              className="btn flex-1 rounded-2xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
          )}
          <button
            onClick={onReturnToLobby}
            className="btn flex-1 rounded-2xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-bold gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Lobby
          </button>
        </div>
      </motion.div>
    </div>
  );
}
