import { RotateCcw, Trophy, ArrowLeft } from 'lucide-react';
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
  if (gameState.phase !== 'GAME_OVER') return null;

  const winner = gameState.winnerId ? gameState.players[gameState.winnerId] : null;
  const durationSec =
    gameState.startedAt && gameState.endedAt
      ? Math.max(1, Math.round((gameState.endedAt - gameState.startedAt) / 1000))
      : 0;
  const minutes = Math.floor(durationSec / 60);
  const seconds = durationSec % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="mv-panel w-full max-w-lg rounded-3xl p-6 space-y-5 border-[#39C982]/40">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#39C982]/20 border border-[#39C982]/40 text-[#39C982]">
            <Trophy className="w-8 h-8" />
          </div>
          <div className="text-xs font-bold uppercase tracking-widest text-[#39C982]">
            Match Complete
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">
            {winner ? `${winner.avatar} ${winner.name} Wins!` : 'Game Over'}
          </h2>
          <p className="text-xs text-[#AAA0BB]">
            Duration: {minutes}m {seconds}s • {gameState.round} Rounds
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#8B70E8]">
            Final Rankings
          </div>
          {gameState.rankings.map((r) => (
            <div
              key={r.playerId}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 border ${
                r.rank === 1
                  ? 'bg-[#39C982]/15 border-[#39C982]/40'
                  : 'bg-[#130F1D]/80 border-white/10'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="font-display text-sm font-extrabold text-[#8B70E8] w-5">
                  #{r.rank}
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/60 text-sm"
                  style={{ backgroundColor: r.tokenColor }}
                >
                  {r.avatar}
                </span>
                <div>
                  <div className="text-sm font-bold text-white">{r.name}</div>
                  <div className="text-[11px] text-[#AAA0BB]">
                    {r.propertiesOwned} properties • Cash ${r.cash}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-extrabold text-white">${r.netWorth}</div>
                <div className="text-[10px] text-[#AAA0BB]">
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
              className="btn flex-1 bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-bold gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
          )}
          <button
            onClick={onReturnToLobby}
            className="btn flex-1 bg-[#6542C7] hover:bg-[#8B70E8] border-none text-white font-bold gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Lobby
          </button>
        </div>
      </div>
    </div>
  );
}
