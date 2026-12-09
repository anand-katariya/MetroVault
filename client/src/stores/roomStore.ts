import { create } from 'zustand';
import type { ChatMessageDTO, GameSettings, RoomSummaryDTO } from '@metrovault/shared';
import { DEFAULT_GAME_SETTINGS } from '@metrovault/shared';

interface RoomStore {
  room: RoomSummaryDTO | null;
  myPlayerId: string | null;
  chatMessages: ChatMessageDTO[];
  draftSettings: GameSettings;
  setRoom: (room: RoomSummaryDTO | null) => void;
  setMyPlayerId: (playerId: string | null) => void;
  setChatMessages: (messages: ChatMessageDTO[]) => void;
  appendChatMessage: (message: ChatMessageDTO) => void;
  setDraftSettings: (patch: Partial<GameSettings>) => void;
  resetRoom: () => void;
}

export const useRoomStore = create<RoomStore>((set) => ({
  room: null,
  myPlayerId: null,
  chatMessages: [],
  draftSettings: { ...DEFAULT_GAME_SETTINGS },

  setRoom: (room) =>
    set((s) => ({
      room,
      draftSettings: room ? { ...room.settings } : s.draftSettings,
    })),

  setMyPlayerId: (myPlayerId) => set({ myPlayerId }),

  setChatMessages: (chatMessages) => set({ chatMessages }),

  appendChatMessage: (message) =>
    set((s) => {
      if (s.chatMessages.some((m) => m.id === message.id)) return s;
      return { chatMessages: [...s.chatMessages, message].slice(-120) };
    }),

  setDraftSettings: (patch) =>
    set((s) => ({ draftSettings: { ...s.draftSettings, ...patch } })),

  resetRoom: () =>
    set({
      room: null,
      myPlayerId: null,
      chatMessages: [],
      draftSettings: { ...DEFAULT_GAME_SETTINGS },
    }),
}));
