import { motion } from 'framer-motion';
import type { BoardMapConfig, GameSettings, GameState } from '@metrovault/shared';
import { BoardSpaceTile } from './BoardSpaceTile';
import { MetroVaultLogo } from './Navbar';

interface GameBoardProps {
  map: BoardMapConfig;
  gameState: GameState;
  settings: GameSettings;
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

function DiceFace({ value }: { value: number }) {
  return (
    <motion.div
      key={value + '-' + Math.random()}
      initial={{ rotate: -25, scale: 0.7 }}
      animate={{ rotate: 0, scale: 1 }}
      className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B70E8] to-[#6542C7] text-lg sm:text-xl font-extrabold text-white shadow-lg border border-white/25"
    >
      {value}
    </motion.div>
  );
}

export function GameBoard({ map, gameState, settings, onSelectSpace }: GameBoardProps) {
  const currentPlayerId = gameState.playerOrder[gameState.currentTurnIndex];
  const currentPlayer = currentPlayerId ? gameState.players[currentPlayerId] : null;
  const activePlayers = Object.values(gameState.players).filter((p) => !p.isBankrupt);
  const recentLogs = [...gameState.logs].slice(-4).reverse();

  return (
    <div className="w-full max-w-[780px] mx-auto aspect-square rounded-2xl border border-[#8B70E8]/30 bg-[#130F1D] p-1.5 sm:p-2.5 shadow-card">
      <div className="grid h-full w-full grid-cols-11 grid-rows-11 gap-0.5 sm:gap-1">
        {map.spaces.map((space) => {
          const { gridStyle, edge } = getGridPlacement(space.index);
          const owned = gameState.properties[space.index];
          const owner = owned ? gameState.players[owned.ownerId] : undefined;
          const playersHere = activePlayers.filter((p) => p.position === space.index);
          const isCurrentTarget = currentPlayer?.position === space.index;

          return (
            <BoardSpaceTile
              key={space.index}
              space={space}
              owned={owned}
              owner={owner}
              playersHere={playersHere}
              isCurrentTarget={isCurrentTarget}
              edge={edge}
              gridStyle={gridStyle}
              onSelect={onSelectSpace}
            />
          );
        })}

        {/* Center Area */}
        <div
          style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
          className="relative flex flex-col justify-between rounded-xl border border-[#8B70E8]/20 bg-gradient-to-br from-[#211A32]/95 via-[#191328] to-[#130F1D] p-2.5 sm:p-5 overflow-hidden"
        >
          {/* Ambient glow */}
          <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#6542C7]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-[#39C982]/10 blur-3xl" />

          {/* Top Bar: Branding, Round, Vacation Pool */}
          <div className="relative flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MetroVaultLogo size={28} />
              <div>
                <div className="font-display text-xs sm:text-base font-bold text-white leading-none">
                  MetroVault
                </div>
                <div className="text-[10px] sm:text-xs text-[#AAA0BB]">{map.name}</div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="rounded-lg bg-[#302448] px-2 py-1 text-[10px] sm:text-xs font-semibold text-white border border-[#8B70E8]/25">
                Round {gameState.round}
              </span>
              {settings.vacationCash && (
                <span className="rounded-lg bg-sky-500/15 px-2 py-1 text-[10px] sm:text-xs font-semibold text-sky-300 border border-sky-400/30">
                  🏖️ Pool: ${gameState.vacationPool}
                </span>
              )}
            </div>
          </div>

          {/* Middle: Current Turn + Dice + Status */}
          <div className="relative my-auto flex flex-col items-center justify-center gap-2 sm:gap-4 text-center py-2">
            {currentPlayer && (
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#302448]/80 px-3 sm:px-4 py-1.5 sm:py-2 border border-[#8B70E8]/30">
                <span
                  className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full border-2 border-white text-sm sm:text-lg"
                  style={{ backgroundColor: currentPlayer.tokenColor }}
                >
                  {currentPlayer.avatar}
                </span>
                <div className="text-left">
                  <div className="text-[10px] uppercase tracking-wider text-[#AAA0BB]">
                    Current Turn
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                    <span>{currentPlayer.name}</span>
                    {currentPlayer.inPrison && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] text-amber-300">
                        In Prison
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Dice */}
            {gameState.lastDice ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <DiceFace value={gameState.lastDice.die1} />
                <DiceFace value={gameState.lastDice.die2} />
                <div className="text-left ml-1">
                  <div className="text-xs sm:text-sm font-bold text-white">
                    Total: {gameState.lastDice.total}
                  </div>
                  {gameState.lastDice.isDoubles && (
                    <div className="text-[10px] sm:text-xs font-semibold text-[#39C982]">
                      DOUBLES!
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#8B70E8]/30 px-4 py-2 text-[11px] sm:text-xs text-[#AAA0BB]">
                {gameState.phase === 'ROLLING_DICE'
                  ? 'Waiting for dice roll...'
                  : `Phase: ${gameState.phase.replace(/_/g, ' ')}`}
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#6542C7]/25 border border-[#8B70E8]/30 px-3 py-0.5 text-[10px] sm:text-xs font-medium text-[#8B70E8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8B70E8]" />
              <span>{gameState.phase.replace(/_/g, ' ')}</span>
            </div>
          </div>

          {/* Bottom: Action Notifications Feed */}
          <div className="relative hidden sm:flex flex-col gap-1 rounded-xl bg-[#130F1D]/75 border border-[#8B70E8]/15 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#AAA0BB]">
              Live Feed
            </div>
            <div className="space-y-1 max-h-20 overflow-y-auto mv-scrollbar">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="text-[11px] text-white/85 truncate"
                  title={log.message}
                >
                  <span className="text-[#8B70E8] mr-1.5">•</span>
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
