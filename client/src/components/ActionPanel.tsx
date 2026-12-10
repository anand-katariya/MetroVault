import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Skull,
} from 'lucide-react';
import {
  GameState,
  PRISON_BAIL_AMOUNT,
} from '@metrovault/shared';

interface ActionPanelProps {
  gameState: GameState;
  myPlayerId: string | null;
  isAnimationBusy: boolean;
  onPayBail: () => void;
  onUseReleaseCard: () => void;
  onSettleDebt: () => void;
  onDeclareBankruptcy: () => void;
}

export function ActionPanel({
  gameState,
  myPlayerId,
  isAnimationBusy,
  onPayBail,
  onUseReleaseCard,
  onSettleDebt,
  onDeclareBankruptcy,
}: ActionPanelProps) {
  const currentPlayerId = gameState.playerOrder[gameState.currentTurnIndex];
  const isMyTurn = Boolean(myPlayerId && currentPlayerId === myPlayerId);
  const myPlayer = myPlayerId ? gameState.players[myPlayerId] : null;

  if (!myPlayer || myPlayer.isBankrupt || gameState.phase === 'GAME_OVER') {
    return null;
  }

  return (
    <div className="space-y-2">
      {/* Pending Debt Settlement */}
      {!isAnimationBusy &&
        gameState.pendingDebt &&
        gameState.pendingDebt.playerId === myPlayerId && (
          <div className="rounded-xl border border-[#DE7448]/60 bg-[#DE7448]/15 p-3 space-y-2">
            <div className="flex items-start gap-2 text-xs text-[#FF9B7D]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  Payment Due: ${gameState.pendingDebt.amount}
                </div>
                <div className="text-white/80 text-[11px]">
                  {gameState.pendingDebt.reason}. Click an owned property to sell buildings or
                  mortgage.
                </div>
              </div>
            </div>
            <button
              disabled={myPlayer.cash < gameState.pendingDebt.amount}
              onClick={onSettleDebt}
              className="btn btn-xs w-full rounded-lg bg-[#39C982] hover:bg-[#2eb372] border-none text-[#0B1C14] font-bold gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Pay ${gameState.pendingDebt.amount}
            </button>
          </div>
        )}

      {/* Prison Options */}
      {!isAnimationBusy &&
        isMyTurn &&
        gameState.phase === 'ROLLING_DICE' &&
        myPlayer.inPrison && (
          <div className="mv-panel rounded-xl p-2.5 grid grid-cols-2 gap-2">
            <button
              disabled={myPlayer.cash < PRISON_BAIL_AMOUNT}
              onClick={onPayBail}
              className="btn btn-xs rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 font-bold"
            >
              Pay ${PRISON_BAIL_AMOUNT} Bail
            </button>
            {myPlayer.releaseCards > 0 && (
              <button
                onClick={onUseReleaseCard}
                className="btn btn-xs rounded-lg bg-[#39C982]/20 hover:bg-[#39C982]/35 border border-[#39C982]/40 text-[#39C982] font-bold gap-1"
              >
                <KeyRound className="w-3 h-3" />
                Pass ({myPlayer.releaseCards})
              </button>
            )}
          </div>
        )}

      {/* Bankrupt Button (Screenshot 2 right-aligned coral-orange button) */}
      {isMyTurn && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onDeclareBankruptcy}
            className="btn btn-xs rounded-lg bg-[#DE7448] hover:bg-[#c86239] border-none text-white font-bold gap-1 px-3"
          >
            <Skull className="w-3.5 h-3.5" />
            Bankrupt
          </button>
        </div>
      )}
    </div>
  );
}
