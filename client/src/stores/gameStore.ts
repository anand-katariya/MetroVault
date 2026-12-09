import { create } from 'zustand';
import type { GameState } from '@metrovault/shared';

interface ToastNotification {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface GameStore {
  gameState: GameState | null;
  selectedSpaceIndex: number | null;
  inspectedPlayerId: string | null;
  tradeModalOpen: boolean;
  tradeTargetPlayerId: string | null;
  mobileChatOpen: boolean;
  toasts: ToastNotification[];
  setGameState: (state: GameState | null) => void;
  setSelectedSpaceIndex: (index: number | null) => void;
  setInspectedPlayerId: (playerId: string | null) => void;
  openTradeModal: (targetPlayerId?: string | null) => void;
  closeTradeModal: () => void;
  setMobileChatOpen: (open: boolean) => void;
  pushToast: (message: string, tone?: ToastNotification['tone']) => void;
  dismissToast: (id: string) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  gameState: null,
  selectedSpaceIndex: null,
  inspectedPlayerId: null,
  tradeModalOpen: false,
  tradeTargetPlayerId: null,
  mobileChatOpen: false,
  toasts: [],

  setGameState: (gameState) => set({ gameState }),
  setSelectedSpaceIndex: (selectedSpaceIndex) => set({ selectedSpaceIndex }),
  setInspectedPlayerId: (inspectedPlayerId) => set({ inspectedPlayerId }),

  openTradeModal: (targetPlayerId = null) =>
    set({ tradeModalOpen: true, tradeTargetPlayerId: targetPlayerId }),

  closeTradeModal: () => set({ tradeModalOpen: false, tradeTargetPlayerId: null }),

  setMobileChatOpen: (mobileChatOpen) => set({ mobileChatOpen }),

  pushToast: (message, tone = 'info') =>
    set((s) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      return { toasts: [...s.toasts, { id, message, tone }].slice(-4) };
    }),

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
