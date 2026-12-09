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
      className={`fixed bottom-4 right-4 z-40 w-80 max-w-[calc(100vw-2rem)] mv-panel rounded-3xl p-4 border-2 shadow-elevated ${
        isTreasure ? 'border-[#A994F5]' : 'border-[#FFC857]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-9 w-9 items-center justify-center rounded-2xl text-base ${
              isTreasure ? 'bg-[#A994F5]/25' : 'bg-[#FFC857]/35'
            }`}
          >
            {isTreasure ? '💎' : '⚡'}
          </span>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#788095] flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#39BFA5]" />
              {drawn.card.deck} Card • {drawn.playerName}
            </div>
            <div className="font-display text-base font-bold text-[#202B46]">
              {drawn.card.title}
            </div>
          </div>
        </div>
        <button
          onClick={onDismiss}
          aria-label="Dismiss card"
          className="rounded-lg p-1 text-[#788095] hover:bg-[#F8F5EC] hover:text-[#202B46]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="mt-2.5 text-xs font-medium text-[#273047] leading-relaxed">
        {drawn.card.description}
      </p>
    </motion.div>
  );
}
