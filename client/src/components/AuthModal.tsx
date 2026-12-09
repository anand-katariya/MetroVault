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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B46]/45 p-4 backdrop-blur-[2px]">
      <div className="mv-panel w-full max-w-md rounded-3xl p-6 relative">
        <button
          onClick={() => {
            clearError();
            onClose();
          }}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-[#788095] hover:bg-[#F8F5EC] hover:text-[#202B46]"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="font-display text-2xl font-bold text-[#202B46] mb-1">
          Welcome to MetroVault
        </h2>
        <p className="text-sm text-[#788095] mb-5">
          Jump in immediately as a guest or use your MetroVault account.
        </p>

        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-1 mb-5">
          {(['guest', 'login', 'register'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                clearError();
                setTab(t);
              }}
              className={`rounded-xl py-2 text-xs font-bold transition-all ${
                tab === t
                  ? 'bg-[#202B46] text-white shadow-sm'
                  : 'text-[#788095] hover:text-[#202B46]'
              }`}
            >
              {t === 'guest' ? 'Guest Play' : t === 'login' ? 'Log In' : 'Register'}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-[#FF806B]/45 bg-[#FF806B]/12 px-3.5 py-2.5 text-xs font-semibold text-[#C9432F]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(tab === 'guest' || tab === 'register') && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#273047] mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={24}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="input input-bordered w-full rounded-xl bg-[#F8F5EC] border-[#E0D9C8] text-[#202B46] focus:border-[#39BFA5]"
                  placeholder="Enter display name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#273047] mb-1.5">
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
                          ? 'bg-[#39BFA5]/20 ring-2 ring-[#39BFA5] scale-105'
                          : 'bg-[#F8F5EC] hover:bg-[#EDE8DA]'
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
                <label className="block text-xs font-bold text-[#273047] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input input-bordered w-full rounded-xl bg-[#F8F5EC] border-[#E0D9C8] text-[#202B46] focus:border-[#39BFA5]"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#273047] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input input-bordered w-full rounded-xl bg-[#F8F5EC] border-[#E0D9C8] text-[#202B46] focus:border-[#39BFA5]"
                  placeholder="Minimum 6 characters"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn w-full rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold shadow-sm"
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

        <div className="mt-4 pt-3 border-t border-[#EAE4D5] flex items-center justify-between text-xs text-[#788095]">
          <Link to="/login" onClick={onClose} className="hover:text-[#202B46] font-semibold">
            Full Login Page
          </Link>
          <Link to="/register" onClick={onClose} className="hover:text-[#202B46] font-semibold">
            Full Sign Up Page
          </Link>
        </div>
      </div>
    </div>
  );
}
