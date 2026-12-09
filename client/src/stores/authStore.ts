import { create } from 'zustand';
import type { AuthUserDTO } from '@metrovault/shared';
import {
  api,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
} from '../services/api';
import { resetSocket } from '../services/socket';

interface AuthStore {
  user: AuthUserDTO | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  loginAsGuest: (displayName: string, avatar: string) => Promise<AuthUserDTO>;
  loginWithEmail: (email: string, password: string) => Promise<AuthUserDTO>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string,
    avatar: string
  ) => Promise<AuthUserDTO>;
  loginWithGoogle: (idToken: string) => Promise<AuthUserDTO>;
  logout: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: getStoredUser(),
  token: getStoredToken(),
  loading: false,
  error: null,

  hydrate: async () => {
    const token = getStoredToken();
    if (!token) return;
    try {
      const { user } = await api.me();
      setStoredAuth(token, user);
      set({ user, token });
    } catch {
      clearStoredAuth();
      set({ user: null, token: null });
    }
  },

  loginAsGuest: async (displayName, avatar) => {
    set({ loading: true, error: null });
    try {
      const { token, user } = await api.guestAuth(displayName, avatar);
      setStoredAuth(token, user);
      resetSocket();
      set({ token, user, loading: false });
      return user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Guest login failed';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  loginWithEmail: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { token, user } = await api.login({ email, password });
      setStoredAuth(token, user);
      resetSocket();
      set({ token, user, loading: false });
      return user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  registerWithEmail: async (email, password, displayName, avatar) => {
    set({ loading: true, error: null });
    try {
      const { token, user } = await api.register({ email, password, displayName, avatar });
      setStoredAuth(token, user);
      resetSocket();
      set({ token, user, loading: false });
      return user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  loginWithGoogle: async (idToken) => {
    set({ loading: true, error: null });
    try {
      const { token, user } = await api.googleLogin(idToken);
      setStoredAuth(token, user);
      resetSocket();
      set({ token, user, loading: false });
      return user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google login failed';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  logout: () => {
    clearStoredAuth();
    resetSocket();
    set({ user: null, token: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
