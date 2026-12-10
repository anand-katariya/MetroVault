import { Dices, Gavel, ShoppingBag, SkipForward } from 'lucide-react';
import type { BoardMapConfig, GameSettings, GameState } from '@metrovault/shared';
import type { BoardAnimationState } from '../hooks/useBoardAnimation';
import { BoardSpaceTile } from './BoardSpaceTile';
import { DicePair3D } from './Dice3D';
import { IndiaBoardCenterpiece } from './IndiaArtwork';
import { PlayerToken } from './PlayerToken';

interface GameBoardProps {
  map: BoardMapConfig;
  gameState: GameState;
  settings: GameSettings;
  myPlayerId: string | null;
  animation: BoardAnimationState;
  rollPending: boolean;
  onRollDice: () => void;
  onBuyProperty: () => void;
  onDeclineProperty: () => void;
  onEndTurn: () => void;
  onSelectSpace: (spaceIndex: number) => void;
}

/**
 * Clockwise RichUp-style layout:
 * 0 (START) top-left -> 1..9 top -> 10 (Prison) top-right
 * -> 11..19 right -> 20 (Vacation) bottom-right -> 21..29 bottom
 * -> 30 (Go to prison) bottom-left -> 31..39 left.
 */
function getGridPlacement(index: number): {
  gridStyle: React.CSSProperties;
  edge: 'bottom' | 'left' | 'top' | 'right' | 'corner';
} {
  if (index === 0) return { gridStyle: { gridColumn: 1, gridRow: 1 }, edge: 'corner' };
  if (index > 0 && index < 10) {
    return { gridStyle: { gridColumn: 1 + index, gridRow: 1 }, edge: 'top' };
  }
  if (index === 10) return { gridStyle: { gridColumn: 11, gridRow: 1 }, edge: 'corner' };
  if (index > 10 && index < 20) {
    return { gridStyle: { gridColumn: 11, gridRow: 1 + (index - 10) }, edge: 'right' };
  }
  if (index === 20) return { gridStyle: { gridColumn: 11, gridRow: 11 }, edge: 'corner' };
  if (index > 20 && index < 30) {
    return { gridStyle: { gridColumn: 11 - (index - 20), gridRow: 11 }, edge: 'bottom' };
  }
  if (index === 30) return { gridStyle: { gridColumn: 1, gridRow: 11 }, edge: 'corner' };
  return { gridStyle: { gridColumn: 1, gridRow: 11 - (index - 30) }, edge: 'left' };
}

export function GameBoard({
  map,
  gameState,
  settings,
  myPlayerId,
  animation,
  rollPending,
  onRollDice,
  onBuyProperty,
  onDeclineProperty,
  onEndTurn,
  onSelectSpace,
}: GameBoardProps) {
  const currentPlayerId = gameState.playerOrder[gameState.currentTurnIndex];
  const currentPlayer = currentPlayerId ? gameState.players[currentPlayerId] : null;
  const isMyTurn = Boolean(myPlayerId && currentPlayerId === myPlayerId);
  const myPlayer = myPlayerId ? gameState.players[myPlayerId] : null;
  const activePlayers = Object.values(gameState.players).filter((p) => !p.isBankrupt);
  const recentLogs = [...gameState.logs].slice(-5).reverse();

  const isAnimationBusy = animation.isDiceRolling || animation.isTokenMoving;

  const canRollFromCenter =
    isMyTurn &&
    gameState.phase === 'ROLLING_DICE' &&
    !gameState.pendingDebt &&
    !isAnimationBusy;

  const pendingSpace =
    !isAnimationBusy &&
    isMyTurn &&
    gameState.phase === 'BUYING_PROPERTY' &&
    gameState.pendingPurchaseSpaceIndex !== null
      ? map.spaces[gameState.pendingPurchaseSpaceIndex]
      : null;

  const canEndTurnFromCenter =
    !isAnimationBusy &&
    isMyTurn &&
    !gameState.pendingDebt &&
    (gameState.phase === 'MANAGING_PROPERTIES' || gameState.phase === 'END_OF_TURN');

  const showDiceValues = gameState.lastDice ?? { die1: 1, die2: 1, total: 2, isDoubles: false };

  return (
    <div className="w-full max-w-[780px] mx-auto aspect-square rounded-2xl border border-[#352B50] bg-[#181326] p-1 sm:p-2 shadow-elevated">
      <div
        className="grid h-full w-full gap-0.5 sm:gap-1"
        style={{
          gridTemplateColumns: '1.42fr repeat(9, minmax(0, 1fr)) 1.42fr',
          gridTemplateRows: '1.42fr repeat(9, minmax(0, 1fr)) 1.42fr',
        }}
      >
        {map.spaces.map((space) => {
          const { gridStyle, edge } = getGridPlacement(space.index);
          const owned = gameState.properties[space.index];
          const owner = owned ? gameState.players[owned.ownerId] : undefined;
          const playersHere = activePlayers.filter((p) => {
            const visualPos = animation.displayPositions[p.id] ?? p.position;
            return visualPos === space.index;
          });
          const currentVisualPos = currentPlayer
            ? animation.displayPositions[currentPlayer.id] ?? currentPlayer.position
            : -1;

          return (
            <BoardSpaceTile
              key={space.index}
              mapId={map.id}
              space={space}
              owned={owned}
              owner={owner}
              playersHere={playersHere}
              currentTurnPlayerId={currentPlayerId}
              movingPlayerId={animation.movingPlayerId}
              landingPlayerId={animation.landingPlayerId}
              hopTick={animation.hopTick}
              isCurrentTarget={currentVisualPos === space.index}
              isHighlighted={animation.highlightedSpaceIndex === space.index}
              edge={edge}
              gridStyle={gridStyle}
              onSelect={onSelectSpace}
            />
          );
        })}

        {/* Center RichUp-style Obsidian Arena */}
        <div
          style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
          className={`mv-board-felt relative flex flex-col items-center justify-between rounded-xl border p-3 sm:p-5 overflow-hidden text-center ${
            map.id === 'india' ? 'border-[#FF9933]/35' : 'border-[#2C2443]'
          }`}
        >
          {map.id === 'india' && (
            <div className="pointer-events-none absolute inset-x-0 top-10 flex justify-center">
              <IndiaBoardCenterpiece />
            </div>
          )}

          {/* Top Status Pill */}
          <div className="relative flex flex-wrap items-center justify-center gap-2">
            {map.id === 'india' && (
              <span className="rounded-full bg-[#FF9933]/20 border border-[#FF9933]/40 px-2.5 py-1 text-[10px] sm:text-xs font-bold text-[#FFC857]">
                🇮🇳 Incredible India
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#211B31] border border-[#352B50] px-3 py-1 text-[10px] sm:text-xs font-bold text-[#DDD7EA]">
              <span className="h-2 w-2 rounded-full bg-[#FFC857]" />
              Round {gameState.round}
            </span>
            {settings.vacationCash && (
              <span className="rounded-full bg-[#211B31] border border-[#352B50] px-3 py-1 text-[10px] sm:text-xs font-bold text-[#39C982]">
                🏖️ Pool: ${gameState.vacationPool}
              </span>
            )}
          </div>

          {/* Center 3D Dice + Primary Action */}
          <div className="my-auto flex flex-col items-center justify-center gap-3 sm:gap-4 py-1">
            {currentPlayer && (
              <div className="inline-flex items-center gap-2 rounded-full bg-[#211B31] border border-[#352B50] px-3 py-1 text-xs font-semibold text-white">
                <PlayerToken
                  color={currentPlayer.tokenColor}
                  avatar={currentPlayer.avatar}
                  size="xs"
                />
                <span>
                  {isMyTurn ? 'Your turn' : `${currentPlayer.name}'s turn`}
                </span>
                {currentPlayer.inPrison && (
                  <span className="rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] text-amber-300">
                    Prison
                  </span>
                )}
              </div>
            )}

            <DicePair3D
              die1={showDiceValues.die1}
              die2={showDiceValues.die2}
              isRolling={animation.isDiceRolling || rollPending}
              rollTrigger={animation.rollTrigger}
              size={54}
            />

            {gameState.lastDice && !animation.isDiceRolling && !rollPending && (
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="text-[#9D94B3]">
                  Rolled {gameState.lastDice.total}
                </span>
                {gameState.lastDice.isDoubles && (
                  <span className="rounded-full bg-[#39C982]/20 px-2 py-0.5 text-[10px] text-[#39C982]">
                    DOUBLES!
                  </span>
                )}
              </div>
            )}

            {canRollFromCenter && (
              <button
                type="button"
                disabled={rollPending}
                onClick={onRollDice}
                className="btn btn-sm sm:btn-md rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold shadow-glow gap-2 px-5"
              >
                <Dices className="w-4 h-4 sm:w-5 sm:h-5" />
                {rollPending
                  ? 'Rolling...'
                  : currentPlayer?.inPrison
                  ? 'Roll for doubles'
                  : 'Roll the dice'}
              </button>
            )}

            {pendingSpace?.property && myPlayer && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={myPlayer.cash < pendingSpace.property.price}
                  onClick={onBuyProperty}
                  className="btn btn-sm rounded-xl bg-[#39C982] hover:bg-[#2eb372] border-none text-[#0B1C14] font-extrabold gap-1.5"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Buy {pendingSpace.name} (${pendingSpace.property.price})
                </button>
                <button
                  type="button"
                  onClick={onDeclineProperty}
                  className="btn btn-sm rounded-xl bg-[#2A223F] hover:bg-[#DE7448] border border-[#3E335C] text-white font-bold gap-1"
                >
                  <Gavel className="w-3.5 h-3.5" />
                  {settings.auctionEnabled ? 'Auction' : 'Decline'}
                </button>
              </div>
            )}

            {canEndTurnFromCenter && (
              <button
                type="button"
                onClick={onEndTurn}
                className="btn btn-sm sm:btn-md rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold gap-2 px-5"
              >
                <SkipForward className="w-4 h-4" />
                {gameState.lastDice?.isDoubles &&
                !myPlayer?.inPrison &&
                (myPlayer?.doublesStreak ?? 0) > 0 &&
                gameState.phase !== 'END_OF_TURN'
                  ? 'Roll doubles again'
                  : 'End turn'}
              </button>
            )}
          </div>

          {/* Bottom Centered Translucent Feed (matches Screenshot 2) */}
          <div className="hidden sm:flex flex-col items-center gap-0.5 max-w-md w-full">
            {recentLogs.map((log, idx) => (
              <div
                key={log.id}
                style={{ opacity: Math.max(0.45, 1 - idx * 0.14) }}
                className="text-[11px] text-[#B8B0CC] truncate max-w-full"
                title={log.message}
              >
                <span className="text-[#8E6FF7] mr-1.5">•</span>
                {log.message}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
