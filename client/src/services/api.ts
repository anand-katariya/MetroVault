import type { AuthUserDTO, BoardMapConfig, GameSettings, RoomSummaryDTO } from '@metrovault/shared';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const TOKEN_STORAGE_KEY = 'metrovault_token';
const USER_STORAGE_KEY = 'metrovault_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredAuth(token: string, user: AuthUserDTO): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

export function getStoredUser(): AuthUserDTO | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUserDTO) : null;
  } catch {
    return null;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getStats: () =>
    request<{ onlinePlayers: number; activeRooms: number; mapsCount: number }>('/api/health/stats'),

  guestAuth: (displayName: string, avatar: string) =>
    request<{ token: string; user: AuthUserDTO }>('/api/auth/guest', {
      method: 'POST',
      body: JSON.stringify({ displayName, avatar }),
    }),

  register: (payload: { email: string; password: string; displayName: string; avatar: string }) =>
    request<{ token: string; user: AuthUserDTO }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUserDTO }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  googleLogin: (idToken: string) =>
    request<{ token: string; user: AuthUserDTO }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    }),

  me: () => request<{ user: AuthUserDTO }>('/api/auth/me'),

  getMaps: () => request<{ maps: BoardMapConfig[] }>('/api/maps'),

  listPublicRooms: () => request<{ rooms: RoomSummaryDTO[] }>('/api/rooms'),

  createRoom: (payload: {
    playerName: string;
    avatar: string;
    token: string;
    tokenColor: string;
    settings?: Partial<GameSettings>;
  }) =>
    request<{ room: RoomSummaryDTO; playerId: string }>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRoom: (code: string) => request<{ room: RoomSummaryDTO }>(`/api/rooms/${encodeURIComponent(code)}`),

  joinRoom: (
    code: string,
    payload: { playerName: string; avatar: string; token: string; tokenColor: string }
  ) =>
    request<{ room: RoomSummaryDTO; playerId: string }>(
      `/api/rooms/${encodeURIComponent(code)}/join`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
};
