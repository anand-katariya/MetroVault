import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { PLAYER_AVATARS } from '@metrovault/shared';
import { useAuthStore } from '../stores/authStore';
import { sound } from '../services/sound';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { loginAsGuest, loginWithEmail, registerWithEmail, loading, error, clearError } =
    useAuthStore();
  const [tab, setTab] = useState<'guest' | 'login' | 'register'>('guest');
  const [displayName, setDisplayName] = useState('TycoonPlayer');
  const [avatar, setAvatar] = useState<string>(PLAYER_AVATARS[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.click();
    try {
      if (tab === 'guest') {
        await loginAsGuest(displayName.trim() || 'Guest', avatar);
      } else if (tab === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(email, password, displayName.trim() || 'Player', avatar);
      }
      onClose();
    } catch {
      // handled in store
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="mv-panel w-full max-w-md rounded-2xl p-6 relative">
        <button
          onClick={() => {
            clearError();
            onClose();
          }}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#9D94B3] hover:bg-[#2A223F] hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="font-display text-xl font-bold text-white mb-1">
          Enter MetroVault
        </h2>
        <p className="text-sm text-[#9D94B3] mb-4">
          Play immediately as a guest or sign in with your account.
        </p>

        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#14101D] border border-[#352B50] p-1 mb-5">
          {(['guest', 'login', 'register'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                clearError();
                setTab(t);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === t
                  ? 'bg-[#714BE4] text-white shadow'
                  : 'text-[#9D94B3] hover:text-white'
              }`}
            >
              {t === 'guest' ? 'Guest Play' : t === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-[#DE7448]/45 bg-[#DE7448]/15 px-3 py-2 text-xs text-[#FF9B7D]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(tab === 'guest' || tab === 'register') && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#9D94B3] mb-1.5">
                  Player Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={24}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="input input-bordered w-full bg-[#14101D] border-[#352B50] text-white"
                  placeholder="Enter display name"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9D94B3] mb-1.5">
                  Choose Avatar
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {PLAYER_AVATARS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAvatar(a)}
                      className={`flex h-10 items-center justify-center rounded-xl text-xl transition-all ${
                        avatar === a
                          ? 'bg-[#714BE4] ring-2 ring-[#8E6FF7]'
                          : 'bg-[#14101D] hover:bg-[#2A223F]'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {(tab === 'login' || tab === 'register') && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#9D94B3] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input input-bordered w-full bg-[#14101D] border-[#352B50] text-white"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9D94B3] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input input-bordered w-full bg-[#14101D] border-[#352B50] text-white"
                  placeholder="Minimum 6 characters"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn w-full rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-semibold"
          >
            {loading
              ? 'Connecting...'
              : tab === 'guest'
              ? 'Continue as Guest'
              : tab === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-[#33294D] flex items-center justify-between text-xs text-[#9D94B3]">
          <Link to="/login" onClick={onClose} className="hover:text-white font-semibold">
            Full Login Page
          </Link>
          <Link to="/register" onClick={onClose} className="hover:text-white font-semibold">
            Full Sign Up Page
          </Link>
        </div>
      </div>
    </div>
  );
}
