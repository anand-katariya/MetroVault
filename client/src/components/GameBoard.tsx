import { Dices } from 'lucide-react';
import type { BoardMapConfig, GameSettings, GameState } from '@metrovault/shared';
import type { BoardAnimationState } from '../hooks/useBoardAnimation';
import { BoardSpaceTile } from './BoardSpaceTile';
import { MetroVaultLogo } from './Artwork';
import { DicePair3D } from './Dice3D';

interface GameBoardProps {
  map: BoardMapConfig;
  gameState: GameState;
  settings: GameSettings;
  myPlayerId: string | null;
  animation: BoardAnimationState;
  rollPending: boolean;
  onRollDice: () => void;
  onSelectSpace: (spaceIndex: number) => void;
}

function getGridPlacement(index: number): {
  gridStyle: React.CSSProperties;
  edge: 'bottom' | 'left' | 'top' | 'right' | 'corner';
} {
  if (index === 0) return { gridStyle: { gridColumn: 11, gridRow: 11 }, edge: 'corner' };
  if (index > 0 && index < 10) {
    return { gridStyle: { gridColumn: 11 - index, gridRow: 11 }, edge: 'bottom' };
  }
  if (index === 10) return { gridStyle: { gridColumn: 1, gridRow: 11 }, edge: 'corner' };
  if (index > 10 && index < 20) {
    return { gridStyle: { gridColumn: 1, gridRow: 11 - (index - 10) }, edge: 'left' };
  }
  if (index === 20) return { gridStyle: { gridColumn: 1, gridRow: 1 }, edge: 'corner' };
  if (index > 20 && index < 30) {
    return { gridStyle: { gridColumn: 1 + (index - 20), gridRow: 1 }, edge: 'top' };
  }
  if (index === 30) return { gridStyle: { gridColumn: 11, gridRow: 1 }, edge: 'corner' };
  return { gridStyle: { gridColumn: 11, gridRow: 1 + (index - 30) }, edge: 'right' };
}

export function GameBoard({
  map,
  gameState,
  settings,
  myPlayerId,
  animation,
  rollPending,
  onRollDice,
  onSelectSpace,
}: GameBoardProps) {
  const currentPlayerId = gameState.playerOrder[gameState.currentTurnIndex];
  const currentPlayer = currentPlayerId ? gameState.players[currentPlayerId] : null;
  const isMyTurn = Boolean(myPlayerId && currentPlayerId === myPlayerId);
  const activePlayers = Object.values(gameState.players).filter((p) => !p.isBankrupt);
  const recentLogs = [...gameState.logs].slice(-4).reverse();

  const canRollFromCenter =
    isMyTurn &&
    gameState.phase === 'ROLLING_DICE' &&
    !gameState.pendingDebt &&
    !animation.isDiceRolling &&
    !animation.isTokenMoving;

  const showDiceValues = gameState.lastDice ?? { die1: 1, die2: 1, total: 2, isDoubles: false };

  return (
    <div className="w-full max-w-[780px] mx-auto aspect-square rounded-[26px] border-2 border-[#E2DAC7] bg-[#EFE9D8] p-1.5 sm:p-3 shadow-elevated">
      <div className="grid h-full w-full grid-cols-11 grid-rows-11 gap-0.5 sm:gap-1.5">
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
              space={space}
              owned={owned}
              owner={owner}
              playersHere={playersHere}
              movingPlayerId={animation.movingPlayerId}
              isCurrentTarget={currentVisualPos === space.index}
              isHighlighted={animation.highlightedSpaceIndex === space.index}
              edge={edge}
              gridStyle={gridStyle}
              onSelect={onSelectSpace}
            />
          );
        })}

        {/* Center Tabletop Felt */}
        <div
          style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
          className="mv-board-felt relative flex flex-col justify-between rounded-2xl border border-[#DFD7C4] p-2.5 sm:p-5 overflow-hidden shadow-inner"
        >
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MetroVaultLogo size={30} />
              <div>
                <div className="font-display text-xs sm:text-base font-bold text-[#202B46] leading-none">
                  MetroVault
                </div>
                <div className="text-[10px] sm:text-xs font-semibold text-[#788095]">
                  {map.name}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="rounded-xl bg-[#FFFFFF] border border-[#E4DEC9] px-2.5 py-1 text-[10px] sm:text-xs font-bold text-[#202B46] shadow-sm">
                Round {gameState.round}
              </span>
              {settings.vacationCash && (
                <span className="rounded-xl bg-[#39BFA5]/15 border border-[#39BFA5]/35 px-2.5 py-1 text-[10px] sm:text-xs font-bold text-[#1B7D6A]">
                  🏖️ Pool: ${gameState.vacationPool}
                </span>
              )}
            </div>
          </div>

          {/* Center Turn + 3D Dice Arena */}
          <div className="my-auto flex flex-col items-center justify-center gap-2.5 sm:gap-4 text-center py-1">
            {currentPlayer && (
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#FFFFFF] px-3 sm:px-4 py-1.5 sm:py-2 border border-[#E4DEC9] shadow-sm">
                <span
                  className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full border-2 border-white text-sm sm:text-lg shadow-token"
                  style={{ backgroundColor: currentPlayer.tokenColor }}
                >
                  {currentPlayer.avatar}
                </span>
                <div className="text-left">
                  <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#788095]">
                    {isMyTurn ? 'Your Turn' : 'Active Turn'}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#202B46] flex items-center gap-1.5">
                    <span>{currentPlayer.name}</span>
                    {currentPlayer.inPrison && (
                      <span className="rounded-full bg-[#FFC857]/40 px-1.5 py-0.5 text-[9px] font-extrabold text-[#202B46]">
                        In Prison
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 3D Dice */}
            <div className="flex flex-col items-center gap-1.5 py-1">
              <DicePair3D
                die1={showDiceValues.die1}
                die2={showDiceValues.die2}
                isRolling={animation.isDiceRolling || rollPending}
                rollTrigger={animation.rollTrigger}
                size={46}
              />

              {gameState.lastDice && !animation.isDiceRolling && !rollPending ? (
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-[#FFFFFF] border border-[#E4DEC9] px-2.5 py-0.5 text-[11px] sm:text-xs font-extrabold text-[#202B46]">
                    Total: {gameState.lastDice.total}
                  </span>
                  {gameState.lastDice.isDoubles && (
                    <span className="rounded-lg bg-[#FFC857] px-2.5 py-0.5 text-[11px] sm:text-xs font-extrabold text-[#202B46]">
                      DOUBLES!
                    </span>
                  )}
                </div>
              ) : (
                <div className="text-[10px] sm:text-xs font-semibold text-[#788095]">
                  {rollPending || animation.isDiceRolling
                    ? 'Rolling dice...'
                    : animation.isTokenMoving
                    ? 'Moving token...'
                    : `Phase: ${gameState.phase.replace(/_/g, ' ')}`}
                </div>
              )}
            </div>

            {canRollFromCenter && (
              <button
                type="button"
                disabled={rollPending}
                onClick={onRollDice}
                className="btn btn-sm sm:btn-md rounded-2xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-extrabold shadow-tabletop gap-2 px-5"
              >
                <Dices className="w-4 h-4 sm:w-5 sm:h-5" />
                {rollPending
                  ? 'Rolling...'
                  : currentPlayer?.inPrison
                  ? 'Roll for Doubles'
                  : 'Roll Dice'}
              </button>
            )}
          </div>

          {/* Bottom Activity Feed */}
          <div className="hidden sm:flex flex-col gap-1 rounded-2xl bg-[#FFFFFF]/90 border border-[#E4DEC9] p-2.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#788095]">
              Table Activity
            </div>
            <div className="space-y-1 max-h-16 overflow-y-auto mv-scrollbar">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="text-[11px] font-medium text-[#273047] truncate"
                  title={log.message}
                >
                  <span className="text-[#39BFA5] font-bold mr-1.5">•</span>
                  {log.message}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
