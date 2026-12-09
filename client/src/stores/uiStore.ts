import { create } from 'zustand';

const SOUND_STORAGE_KEY = 'metrovault_sound_enabled';

function loadInitialSound(): boolean {
  try {
    const val = localStorage.getItem(SOUND_STORAGE_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

interface UiStore {
  soundEnabled: boolean;
  toggleSound: () => void;
  setSoundEnabled: (enabled: boolean) => void;
}

export const useUiStore = create<UiStore>((set) => ({
  soundEnabled: loadInitialSound(),
  toggleSound: () =>
    set((s) => {
      const next = !s.soundEnabled;
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return { soundEnabled: next };
    }),
  setSoundEnabled: (enabled) => {
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
    } catch {
      // ignore
    }
    set({ soundEnabled: enabled });
  },
}));
