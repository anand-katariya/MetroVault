import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Dices,
  Gavel,
  Handshake,
  KeyRound,
  ShoppingBag,
  SkipForward,
  Skull,
} from 'lucide-react';
import {
  BoardMapConfig,
  GameSettings,
  GameState,
  PRISON_BAIL_AMOUNT,
} from '@metrovault/shared';

interface ActionPanelProps {
  gameState: GameState;
  map: BoardMapConfig;
  settings: GameSettings;
  myPlayerId: string | null;
  onRollDice: () => void;
  onBuyProperty: () => void;
  onDeclineProperty: () => void;
  onEndTurn: () => void;
  onPayBail: () => void;
  onUseReleaseCard: () => void;
  onSettleDebt: () => void;
  onDeclareBankruptcy: () => void;
  onOpenTrade: () => void;
  onInspectSpace: (spaceIndex: number) => void;
}

export function ActionPanel({
  gameState,
  map,
  settings,
  myPlayerId,
  onRollDice,
  onBuyProperty,
  onDeclineProperty,
  onEndTurn,
  onPayBail,
  onUseReleaseCard,
  onSettleDebt,
  onDeclareBankruptcy,
  onOpenTrade,
  onInspectSpace,
}: ActionPanelProps) {
  const currentPlayerId = gameState.playerOrder[gameState.currentTurnIndex];
  const currentPlayer = currentPlayerId ? gameState.players[currentPlayerId] : null;
  const isMyTurn = Boolean(myPlayerId && currentPlayerId === myPlayerId);
  const myPlayer = myPlayerId ? gameState.players[myPlayerId] : null;

  const pendingSpace =
    gameState.pendingPurchaseSpaceIndex !== null
      ? map.spaces[gameState.pendingPurchaseSpaceIndex]
      : null;

  const myOwnedCount = myPlayerId
    ? Object.values(gameState.properties).filter((p) => p.ownerId === myPlayerId).length
    : 0;

  const pendingTradeCount = gameState.activeTrades.filter(
    (t) =>
      (t.status === 'PENDING' || t.status === 'COUNTERED') &&
      (t.toPlayerId === myPlayerId || t.fromPlayerId === myPlayerId)
  ).length;

  return (
    <div className="mv-panel rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-display text-sm font-bold text-white uppercase tracking-wider">
          Actions
        </span>
        {currentPlayer && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isMyTurn
                ? 'bg-[#39C982]/20 text-[#39C982]'
                : 'bg-[#302448] text-[#AAA0BB]'
            }`}
          >
            {isMyTurn ? 'Your Turn' : `${currentPlayer.name}'s Turn`}
          </span>
        )}
      </div>

      {/* Pending Debt Banner */}
      {gameState.pendingDebt && gameState.pendingDebt.playerId === myPlayerId && myPlayer && (
        <div className="rounded-xl border border-[#ED5B70]/50 bg-[#ED5B70]/15 p-3 space-y-2.5">
          <div className="flex items-start gap-2 text-xs text-[#ED5B70]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">
                Payment Required: ${gameState.pendingDebt.amount}
              </div>
              <div className="text-white/80">
                {gameState.pendingDebt.reason}. Click any owned tile on the board to sell
                buildings or mortgage properties.
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              disabled={myPlayer.cash < gameState.pendingDebt.amount}
              onClick={onSettleDebt}
              className="btn btn-sm flex-1 bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-bold"
            >
              <CheckCircle2 className="w-4 h-4" />
              Pay ${gameState.pendingDebt.amount}
            </button>
            <button
              onClick={onDeclareBankruptcy}
              className="btn btn-sm bg-[#ED5B70] hover:bg-[#dc455b] border-none text-white gap-1"
            >
              <Skull className="w-4 h-4" />
              Bankrupt
            </button>
          </div>
        </div>
      )}

      {/* Turn-based Actions */}
      {isMyTurn && myPlayer && !myPlayer.isBankrupt && gameState.phase !== 'GAME_OVER' ? (
        <div className="space-y-2.5">
          {gameState.phase === 'ROLLING_DICE' && !gameState.pendingDebt && (
            <>
              <button
                onClick={onRollDice}
                className="btn btn-md w-full bg-gradient-to-r from-[#6542C7] to-[#8B70E8] hover:opacity-95 border-none text-white font-bold shadow-glow gap-2"
              >
                <Dices className="w-5 h-5" />
                {myPlayer.inPrison ? 'Roll for Doubles' : 'Roll Dice'}
              </button>

              {myPlayer.inPrison && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={myPlayer.cash < PRISON_BAIL_AMOUNT}
                    onClick={onPayBail}
                    className="btn btn-sm bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200"
                  >
                    Pay ${PRISON_BAIL_AMOUNT} Bail
                  </button>
                  {myPlayer.releaseCards > 0 && (
                    <button
                      onClick={onUseReleaseCard}
                      className="btn btn-sm bg-[#39C982]/20 hover:bg-[#39C982]/30 border border-[#39C982]/40 text-[#39C982] gap-1"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Use Pass ({myPlayer.releaseCards})
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {gameState.phase === 'BUYING_PROPERTY' && pendingSpace?.property && (
            <div className="rounded-xl bg-[#130F1D]/80 border border-[#8B70E8]/30 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-[#AAA0BB]">Available Property</div>
                  <div className="text-sm font-bold text-white">{pendingSpace.name}</div>
                </div>
                <div className="text-base font-extrabold text-[#39C982]">
                  ${pendingSpace.property.price}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={myPlayer.cash < pendingSpace.property.price}
                  onClick={onBuyProperty}
                  className="btn btn-sm bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-bold gap-1"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Buy
                </button>
                <button
                  onClick={onDeclineProperty}
                  className="btn btn-sm bg-[#302448] hover:bg-[#ED5B70]/80 border border-[#8B70E8]/30 text-white gap-1"
                >
                  {settings.auctionEnabled ? (
                    <>
                      <Gavel className="w-4 h-4" />
                      Auction
                    </>
                  ) : (
                    'Decline'
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={() => onInspectSpace(pendingSpace.index)}
                className="text-[11px] text-[#8B70E8] hover:underline w-full text-center"
              >
                Inspect full rent & build details
              </button>
            </div>
          )}

          {(gameState.phase === 'MANAGING_PROPERTIES' || gameState.phase === 'END_OF_TURN') &&
            !gameState.pendingDebt && (
              <div className="space-y-2">
                {myOwnedCount > 0 && (
                  <div className="rounded-xl bg-[#130F1D]/70 border border-[#8B70E8]/20 px-3 py-2 text-xs text-[#AAA0BB] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#8B70E8] shrink-0" />
                    <span>Click any owned board tile to build houses/hotels or mortgage.</span>
                  </div>
                )}

                <button
                  onClick={onEndTurn}
                  className="btn btn-md w-full bg-[#39C982] hover:bg-[#2eb372] border-none text-[#091B12] font-extrabold gap-2"
                >
                  <SkipForward className="w-4 h-4" />
                  {gameState.lastDice?.isDoubles &&
                  !myPlayer.inPrison &&
                  myPlayer.doublesStreak > 0 &&
                  gameState.phase !== 'END_OF_TURN'
                    ? 'Take Bonus Doubles Roll'
                    : 'End Turn'}
                </button>
              </div>
            )}
        </div>
      ) : (
        <div className="rounded-xl bg-[#130F1D]/60 border border-white/10 p-3 text-center text-xs text-[#AAA0BB]">
          {gameState.phase === 'GAME_OVER'
            ? 'Match finished!'
            : gameState.phase === 'AUCTION'
            ? 'Live auction in progress...'
            : `Waiting for ${currentPlayer?.name ?? 'current player'}...`}
        </div>
      )}

      {/* Always-available Trade Button */}
      {myPlayer && !myPlayer.isBankrupt && gameState.phase !== 'GAME_OVER' && (
        <button
          onClick={onOpenTrade}
          className="btn btn-sm w-full bg-[#211A32] hover:bg-[#302448] border border-[#8B70E8]/35 text-white gap-2"
        >
          <Handshake className="w-4 h-4 text-[#8B70E8]" />
          <span>Trade Center</span>
          {pendingTradeCount > 0 && (
            <span className="badge badge-sm bg-[#39C982] text-[#091B12] border-none font-bold">
              {pendingTradeCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
