import { Sparkles, X } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import type { GameCard } from '@metrovault/shared';

interface CardPopupProps {
  drawn: { card: GameCard; playerName: string; timestamp: number } | null;
  onDismiss: () => void;
}

export function CardPopup({ drawn, onDismiss }: CardPopupProps) {
  const prefersReduced = useReducedMotion();
  if (!drawn) return null;
  const isTreasure = drawn.card.deck === 'TREASURE';

  return (
    <motion.div
      key={drawn.timestamp}
      initial={prefersReduced ? false : { opacity: 0, rotateY: 75, scale: 0.9 }}
      animate={{ opacity: 1, rotateY: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`fixed bottom-4 right-4 z-40 w-80 max-w-[calc(100vw-2rem)] mv-panel rounded-2xl p-4 shadow-glow ${
        isTreasure ? 'border-amber-400/50' : 'border-pink-400/50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-base ${
              isTreasure ? 'bg-amber-500/25 text-amber-300' : 'bg-pink-500/25 text-pink-300'
            }`}
          >
            {isTreasure ? '💎' : '❓'}
          </span>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8E6FF7] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              {drawn.card.deck} Card • {drawn.playerName}
            </div>
            <div className="font-display text-sm font-bold text-white">{drawn.card.title}</div>
          </div>
        </div>
        <button
          onClick={onDismiss}
          aria-label="Dismiss card"
          className="rounded p-1 text-[#9D94B3] hover:bg-[#2A223F] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="mt-2 text-xs text-[#9D94B3] leading-relaxed">{drawn.card.description}</p>
    </motion.div>
  );
}
