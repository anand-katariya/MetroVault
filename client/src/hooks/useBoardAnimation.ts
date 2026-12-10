import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { GameState, getBoardMap } from '@metrovault/shared';
import { sound } from '../services/sound';

export interface BoardAnimationState {
  displayPositions: Record<string, number>;
  isDiceRolling: boolean;
  rollTrigger: number;
  isTokenMoving: boolean;
  highlightedSpaceIndex: number | null;
  movingPlayerId: string | null;
  landingPlayerId: string | null;
  hopTick: number;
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
  const lastAnimatedVersionRef = useRef<number>(-1);
  const timersRef = useRef<number[]>([]);

  const [displayPositions, setDisplayPositions] = useState<Record<string, number>>(() =>
    extractPositions(gameState)
  );
  const [isDiceRolling, setIsDiceRolling] = useState(false);
  const [rollTrigger, setRollTrigger] = useState(0);
  const [isTokenMoving, setIsTokenMoving] = useState(false);
  const [movingPlayerId, setMovingPlayerId] = useState<string | null>(null);
  const [landingPlayerId, setLandingPlayerId] = useState<string | null>(null);
  const [hopTick, setHopTick] = useState(0);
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
      lastAnimatedVersionRef.current = -1;
      setDisplayPositions({});
      setIsDiceRolling(false);
      setIsTokenMoving(false);
      setMovingPlayerId(null);
      setLandingPlayerId(null);
      setHighlightedSpaceIndex(null);
      return;
    }

    const prev = prevStateRef.current;

    // Initial load, reconnect, rematch, or room change -> snap immediately (never replay old animations)
    if (!prev || prev.roomId !== gameState.roomId || gameState.version <= 1) {
      clearTimers();
      prevStateRef.current = gameState;
      lastAnimatedVersionRef.current = gameState.version;
      setDisplayPositions(extractPositions(gameState));
      setIsDiceRolling(false);
      setIsTokenMoving(false);
      setMovingPlayerId(null);
      setLandingPlayerId(null);
      setHighlightedSpaceIndex(null);
      return;
    }

    // Prevent duplicate animations for the same version (e.g. StrictMode or non-mutating re-render)
    if (
      gameState.version <= prev.version ||
      gameState.version === lastAnimatedVersionRef.current
    ) {
      prevStateRef.current = gameState;
      return;
    }

    prevStateRef.current = gameState;
    lastAnimatedVersionRef.current = gameState.version;
    clearTimers();

    const boardSpaceCount = getBoardMap(gameState.mapId).spaceCount;

    const diceJustRolled = Boolean(
      gameState.lastDice &&
        ((!prev.hasRolledThisTurn && gameState.hasRolledThisTurn) ||
          (prev.logs.length < gameState.logs.length &&
            gameState.logs
              .slice(prev.logs.length)
              .some((l) => l.type === 'DICE')))
    );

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
      setLandingPlayerId(null);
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
      setMovingPlayerId(null);
      setLandingPlayerId(null);
      return;
    }

    // Hold tokens at previous positions while dice tumble
    setDisplayPositions(prevPositions);
    setLandingPlayerId(null);

    let startMoveDelay = 0;
    if (diceJustRolled) {
      setIsDiceRolling(true);
      setRollTrigger((r) => r + 1);
      sound.diceRoll();
      startMoveDelay = 780;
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
        const dist = (fromPos - toPos + boardSpaceCount) % boardSpaceCount;
        for (let s = 1; s <= dist; s++) {
          steps.push((fromPos - s + boardSpaceCount) % boardSpaceCount);
        }
      } else {
        const dist = (toPos - fromPos + boardSpaceCount) % boardSpaceCount;
        for (let s = 1; s <= dist; s++) {
          steps.push((fromPos + s) % boardSpaceCount);
        }
      }

      if (steps.length > 0) {
        setIsTokenMoving(true);
        setMovingPlayerId(movedId);

        const stepIntervalMs = 115;
        steps.forEach((tileIdx, i) => {
          const t = window.setTimeout(() => {
            setDisplayPositions((cur) => ({ ...cur, [movedId!]: tileIdx }));
            setHopTick((k) => k + 1);
            sound.tokenStep();
          }, startMoveDelay + i * stepIntervalMs);
          timersRef.current.push(t);
        });

        const arrivalDelay = startMoveDelay + steps.length * stepIntervalMs + 40;
        const arriveTimer = window.setTimeout(() => {
          setDisplayPositions(nextPositions);
          setIsTokenMoving(false);
          setMovingPlayerId(null);
          setLandingPlayerId(movedId);
          setHighlightedSpaceIndex(toPos);

          const clearLanding = window.setTimeout(() => setLandingPlayerId(null), 360);
          const clearHl = window.setTimeout(() => setHighlightedSpaceIndex(null), 1400);
          timersRef.current.push(clearLanding, clearHl);
        }, arrivalDelay);
        timersRef.current.push(arriveTimer);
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
    landingPlayerId,
    hopTick,
  };
}
