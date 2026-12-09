import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { GameState } from '@metrovault/shared';
import { sound } from '../services/sound';

export interface BoardAnimationState {
  displayPositions: Record<string, number>;
  isDiceRolling: boolean;
  rollTrigger: number;
  isTokenMoving: boolean;
  highlightedSpaceIndex: number | null;
  movingPlayerId: string | null;
}

function extractPositions(state: GameState | null): Record<string, number> {
  if (!state) return {};
  const map: Record<string, number> = {};
  for (const [id, p] of Object.entries(state.players)) {
    map[id] = p.position;
  }
  return map;
}

export function useBoardAnimation(gameState: GameState | null): BoardAnimationState {
  const prefersReduced = useReducedMotion();
  const prevStateRef = useRef<GameState | null>(null);
  const timersRef = useRef<number[]>([]);

  const [displayPositions, setDisplayPositions] = useState<Record<string, number>>(() =>
    extractPositions(gameState)
  );
  const [isDiceRolling, setIsDiceRolling] = useState(false);
  const [rollTrigger, setRollTrigger] = useState(0);
  const [isTokenMoving, setIsTokenMoving] = useState(false);
  const [movingPlayerId, setMovingPlayerId] = useState<string | null>(null);
  const [highlightedSpaceIndex, setHighlightedSpaceIndex] = useState<number | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (!gameState) {
      clearTimers();
      prevStateRef.current = null;
      setDisplayPositions({});
      setIsDiceRolling(false);
      setIsTokenMoving(false);
      setMovingPlayerId(null);
      setHighlightedSpaceIndex(null);
      return;
    }

    const prev = prevStateRef.current;
    prevStateRef.current = gameState;

    // Initial load, rematch, or room change -> snap immediately (reconnect-safe)
    if (!prev || prev.roomId !== gameState.roomId || gameState.version <= 1) {
      clearTimers();
      setDisplayPositions(extractPositions(gameState));
      setIsDiceRolling(false);
      setIsTokenMoving(false);
      setMovingPlayerId(null);
      setHighlightedSpaceIndex(null);
      return;
    }

    if (gameState.version === prev.version) return;

    clearTimers();

    const diceJustRolled = Boolean(
      gameState.lastDice &&
        ((!prev.hasRolledThisTurn && gameState.hasRolledThisTurn) ||
          prev.logs.length < gameState.logs.length &&
            gameState.logs
              .slice(prev.logs.length)
              .some((l) => l.type === 'DICE'))
    );

    // Find moved player (usually active turn player)
    let movedId: string | null = null;
    for (const pid of gameState.playerOrder) {
      const pPrev = prev.players[pid];
      const pNext = gameState.players[pid];
      if (pPrev && pNext && pPrev.position !== pNext.position) {
        movedId = pid;
        break;
      }
    }

    if (prefersReduced) {
      setDisplayPositions(extractPositions(gameState));
      setIsDiceRolling(false);
      setIsTokenMoving(false);
      setMovingPlayerId(null);
      if (movedId) {
        const dest = gameState.players[movedId].position;
        setHighlightedSpaceIndex(dest);
        const t = window.setTimeout(() => setHighlightedSpaceIndex(null), 1100);
        timersRef.current.push(t);
      }
      return;
    }

    const prevPositions = extractPositions(prev);
    const nextPositions = extractPositions(gameState);

    if (!diceJustRolled && !movedId) {
      setDisplayPositions(nextPositions);
      setIsDiceRolling(false);
      setIsTokenMoving(false);
      return;
    }

    // Hold at previous positions while dice tumble
    setDisplayPositions(prevPositions);

    let startMoveDelay = 0;
    if (diceJustRolled) {
      setIsDiceRolling(true);
      setRollTrigger((r) => r + 1);
      sound.diceRoll();
      startMoveDelay = 760;
      const diceDoneTimer = window.setTimeout(() => {
        setIsDiceRolling(false);
        sound.diceLand();
      }, startMoveDelay);
      timersRef.current.push(diceDoneTimer);
    } else {
      setIsDiceRolling(false);
    }

    if (movedId) {
      const fromPos = prevPositions[movedId] ?? 0;
      const toPos = nextPositions[movedId] ?? 0;
      const pPrev = prev.players[movedId];
      const pNext = gameState.players[movedId];
      const sentDirectlyToPrison = Boolean(pNext?.inPrison && !pPrev?.inPrison);
      const isBackwardCard =
        gameState.lastDrawnCard?.playerId === movedId &&
        gameState.lastDrawnCard.card.effectType === 'MOVE_BACKWARD';

      const steps: number[] = [];
      if (sentDirectlyToPrison) {
        steps.push(toPos);
      } else if (isBackwardCard) {
        const dist = (fromPos - toPos + 40) % 40;
        for (let s = 1; s <= dist; s++) {
          steps.push((fromPos - s + 40) % 40);
        }
      } else {
        const dist = (toPos - fromPos + 40) % 40;
        for (let s = 1; s <= dist; s++) {
          steps.push((fromPos + s) % 40);
        }
      }

      if (steps.length > 0) {
        setIsTokenMoving(true);
        setMovingPlayerId(movedId);

        const stepIntervalMs = 105;
        steps.forEach((tileIdx, i) => {
          const t = window.setTimeout(() => {
            setDisplayPositions((cur) => ({ ...cur, [movedId!]: tileIdx }));
            sound.tokenStep();
          }, startMoveDelay + i * stepIntervalMs);
          timersRef.current.push(t);
        });

        const endDelay = startMoveDelay + steps.length * stepIntervalMs + 60;
        const finishTimer = window.setTimeout(() => {
          setDisplayPositions(nextPositions);
          setIsTokenMoving(false);
          setMovingPlayerId(null);
          setHighlightedSpaceIndex(toPos);
          const clearHl = window.setTimeout(() => setHighlightedSpaceIndex(null), 1300);
          timersRef.current.push(clearHl);
        }, endDelay);
        timersRef.current.push(finishTimer);
      }
    }
  }, [gameState, prefersReduced]);

  return {
    displayPositions,
    isDiceRolling,
    rollTrigger,
    isTokenMoving,
    highlightedSpaceIndex,
    movingPlayerId,
  };
}
