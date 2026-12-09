import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { PLAYER_AVATARS } from '@metrovault/shared';
import { useAuthStore } from '../stores/authStore';
import { Navbar } from '../components/Navbar';
import { MetroVaultLogo } from '../components/Artwork';
import { sound } from '../services/sound';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const { loginWithEmail, registerWithEmail, loginAsGuest, loading, error, clearError } =
    useAuthStore();

  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState<string>(PLAYER_AVATARS[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [guestName, setGuestName] = useState('GuestTycoon');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.click();
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(email, password, displayName.trim() || 'Player', avatar);
      }
      navigate('/lobby');
    } catch {
      // error stored in store
    }
  };

  const handleGuest = async () => {
    sound.click();
    try {
      await loginAsGuest(guestName.trim() || 'GuestTycoon', avatar);
      navigate('/lobby');
    } catch {
      // error stored in store
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F5EC] flex flex-col">
      <Navbar />

      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-10">
        <div className="grid w-full gap-6 md:grid-cols-12 items-stretch">
          {/* Left Form Card */}
          <div className="mv-panel md:col-span-7 rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <MetroVaultLogo size={42} />
              <div>
                <h1 className="font-display text-2xl font-bold text-[#202B46]">
                  {mode === 'login' ? 'Sign In to MetroVault' : 'Create Your Account'}
                </h1>
                <p className="text-xs text-[#788095]">
                  {mode === 'login'
                    ? 'Access your saved account across devices and rooms.'
                    : 'Join private rooms, host custom rules, and save your profile.'}
                </p>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-[#FF806B]/50 bg-[#FF806B]/12 px-4 py-3 text-xs font-semibold text-[#C9432F]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-[#273047] mb-1.5">
                      Player Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={24}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. MidtownBaron"
                      className="input input-bordered w-full rounded-xl bg-[#F8F5EC] border-[#E0D9C8] text-[#202B46]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#273047] mb-1.5">
                      Select Avatar
                    </label>
                    <div className="grid grid-cols-6 gap-2">
                      {PLAYER_AVATARS.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setAvatar(a)}
                          className={`flex h-10 items-center justify-center rounded-xl text-xl transition ${
                            avatar === a
                              ? 'bg-[#39BFA5]/20 ring-2 ring-[#39BFA5]'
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

              <div>
                <label className="block text-xs font-bold text-[#273047] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input input-bordered w-full rounded-xl bg-[#F8F5EC] border-[#E0D9C8] text-[#202B46]"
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
                  placeholder="Minimum 6 characters"
                  className="input input-bordered w-full rounded-xl bg-[#F8F5EC] border-[#E0D9C8] text-[#202B46]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn w-full rounded-xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-bold gap-2"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center text-xs text-[#788095] pt-1">
              {mode === 'login' ? (
                <>
                  New to MetroVault?{' '}
                  <Link
                    to="/register"
                    onClick={clearError}
                    className="font-bold text-[#39BFA5] hover:underline"
                  >
                    Create an account
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <Link
                    to="/login"
                    onClick={clearError}
                    className="font-bold text-[#39BFA5] hover:underline"
                  >
                    Sign in here
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Right Instant Guest Entry Card */}
          <div className="mv-card md:col-span-5 rounded-3xl p-6 flex flex-col justify-between bg-gradient-to-br from-[#FFFFFF] to-[#F3EFE4]">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC857]/30 px-3 py-1 text-xs font-bold text-[#202B46]">
                <Sparkles className="w-3.5 h-3.5" />
                Instant Table Entry
              </div>
              <h2 className="font-display text-xl font-bold text-[#202B46]">
                Jump in as a Guest
              </h2>
              <p className="text-sm text-[#788095]">
                Want to play a quick round with friends? Enter a display name and start
                immediately—no email required.
              </p>

              <div>
                <label className="block text-xs font-bold text-[#273047] mb-1.5">
                  Guest Name
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="input input-bordered w-full rounded-xl bg-[#FFFFFF] border-[#E0D9C8] text-[#202B46]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PLAYER_AVATARS.slice(0, 6).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAvatar(a)}
                    className={`h-9 w-9 rounded-xl text-lg ${
                      avatar === a
                        ? 'bg-[#39BFA5]/20 ring-2 ring-[#39BFA5]'
                        : 'bg-[#FFFFFF] border border-[#E6DFCE]'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGuest}
              className="btn w-full mt-6 rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
            >
              Play as Guest
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
