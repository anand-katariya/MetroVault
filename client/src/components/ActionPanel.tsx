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
  isAnimationBusy: boolean;
  rollPending: boolean;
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
  isAnimationBusy,
  rollPending,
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
    <div className="mv-panel rounded-3xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-display text-sm font-bold text-[#202B46] uppercase tracking-wider">
          Actions
        </span>
        {currentPlayer && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              isMyTurn
                ? 'bg-[#39BFA5]/20 text-[#1B7D6A]'
                : 'bg-[#F8F5EC] border border-[#E6DFCE] text-[#788095]'
            }`}
          >
            {isMyTurn ? 'Your Turn' : `${currentPlayer.name}'s Turn`}
          </span>
        )}
      </div>

      {/* Pending Debt Banner */}
      {!isAnimationBusy &&
        gameState.pendingDebt &&
        gameState.pendingDebt.playerId === myPlayerId &&
        myPlayer && (
          <div className="rounded-2xl border border-[#FF806B]/55 bg-[#FFF0ED] p-3.5 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-[#C9432F]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold">
                  Payment Required: ${gameState.pendingDebt.amount}
                </div>
                <div className="text-[#273047] mt-0.5">
                  {gameState.pendingDebt.reason}. Tap any owned board tile to sell buildings or
                  mortgage properties.
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                disabled={myPlayer.cash < gameState.pendingDebt.amount}
                onClick={onSettleDebt}
                className="btn btn-sm flex-1 rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
              >
                <CheckCircle2 className="w-4 h-4" />
                Pay ${gameState.pendingDebt.amount}
              </button>
              <button
                onClick={onDeclareBankruptcy}
                className="btn btn-sm rounded-xl bg-[#FF806B] hover:bg-[#ea6b56] border-none text-white font-bold gap-1"
              >
                <Skull className="w-4 h-4" />
                Bankrupt
              </button>
            </div>
          </div>
        )}

      {/* Turn-based Actions */}
      {isAnimationBusy ? (
        <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3.5 text-center text-xs font-semibold text-[#788095]">
          Resolving dice roll & token movement...
        </div>
      ) : isMyTurn && myPlayer && !myPlayer.isBankrupt && gameState.phase !== 'GAME_OVER' ? (
        <div className="space-y-2.5">
          {gameState.phase === 'ROLLING_DICE' && !gameState.pendingDebt && (
            <>
              <button
                disabled={rollPending}
                onClick={onRollDice}
                className="btn btn-md w-full rounded-2xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-extrabold shadow-sm gap-2"
              >
                <Dices className="w-5 h-5" />
                {rollPending
                  ? 'Rolling...'
                  : myPlayer.inPrison
                  ? 'Roll for Doubles'
                  : 'Roll Dice'}
              </button>

              {myPlayer.inPrison && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={myPlayer.cash < PRISON_BAIL_AMOUNT}
                    onClick={onPayBail}
                    className="btn btn-sm rounded-xl bg-[#FFC857]/30 hover:bg-[#FFC857]/45 border border-[#FFC857] text-[#202B46] font-bold"
                  >
                    Pay ${PRISON_BAIL_AMOUNT} Bail
                  </button>
                  {myPlayer.releaseCards > 0 && (
                    <button
                      onClick={onUseReleaseCard}
                      className="btn btn-sm rounded-xl bg-[#39BFA5]/20 hover:bg-[#39BFA5]/30 border border-[#39BFA5]/50 text-[#1B7D6A] font-bold gap-1"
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
            <div className="rounded-2xl bg-[#F8F5EC] border-2 border-[#39BFA5]/45 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#788095]">
                    Unowned Property
                  </div>
                  <div className="text-base font-extrabold text-[#202B46]">
                    {pendingSpace.name}
                  </div>
                </div>
                <div className="text-lg font-extrabold text-[#1B7D6A]">
                  ${pendingSpace.property.price}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={myPlayer.cash < pendingSpace.property.price}
                  onClick={onBuyProperty}
                  className="btn btn-sm rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold gap-1"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Buy Property
                </button>
                <button
                  onClick={onDeclineProperty}
                  className="btn btn-sm rounded-xl bg-[#202B46] hover:bg-[#FF806B] border-none text-white font-bold gap-1"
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
                className="text-[11px] font-bold text-[#202B46] hover:text-[#39BFA5] underline w-full text-center"
              >
                Inspect full rent & build details
              </button>
            </div>
          )}

          {(gameState.phase === 'MANAGING_PROPERTIES' || gameState.phase === 'END_OF_TURN') &&
            !gameState.pendingDebt && (
              <div className="space-y-2">
                {myOwnedCount > 0 && (
                  <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] px-3 py-2 text-xs text-[#788095] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#A994F5] shrink-0" />
                    <span>Tap any owned board tile to build houses/hotels or mortgage.</span>
                  </div>
                )}

                <button
                  onClick={onEndTurn}
                  className="btn btn-md w-full rounded-2xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-extrabold gap-2"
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
        <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-3 text-center text-xs font-semibold text-[#788095]">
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
          className="btn btn-sm w-full rounded-xl bg-[#F8F5EC] hover:bg-[#EDE8DA] border border-[#DCD4C0] text-[#202B46] font-bold gap-2"
        >
          <Handshake className="w-4 h-4 text-[#A994F5]" />
          <span>Trade Center</span>
          {pendingTradeCount > 0 && (
            <span className="badge badge-sm bg-[#39BFA5] text-white border-none font-bold">
              {pendingTradeCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
