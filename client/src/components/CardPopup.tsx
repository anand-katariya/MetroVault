import { Sparkles, X } from 'lucide-react';
import { motion } from 'framer-motion';
import type { GameCard } from '@metrovault/shared';

interface CardPopupProps {
  drawn: { card: GameCard; playerName: string; timestamp: number } | null;
  onDismiss: () => void;
}

export function CardPopup({ drawn, onDismiss }: CardPopupProps) {
  if (!drawn) return null;
  const isTreasure = drawn.card.deck === 'TREASURE';

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-4 right-4 z-40 w-80 max-w-[calc(100vw-2rem)] mv-panel rounded-2xl p-4 border-[#8B70E8]/50 shadow-glow"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-base ${
              isTreasure ? 'bg-purple-500/25 text-purple-300' : 'bg-pink-500/25 text-pink-300'
            }`}
          >
            {isTreasure ? '💎' : '⚡'}
          </span>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8B70E8] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              {drawn.card.deck} Card • {drawn.playerName}
            </div>
            <div className="font-display text-sm font-bold text-white">{drawn.card.title}</div>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className="rounded p-1 text-[#AAA0BB] hover:bg-[#302448] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="mt-2 text-xs text-[#AAA0BB] leading-relaxed">{drawn.card.description}</p>
    </motion.div>
  );
}
