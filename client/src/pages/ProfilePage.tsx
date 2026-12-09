import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useRoomStore } from '../stores/roomStore';
import { useUiStore } from '../stores/uiStore';
import { Navbar } from '../components/Navbar';

interface ProfilePageProps {
  onOpenAuth: () => void;
}

export function ProfilePage({ onOpenAuth }: ProfilePageProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { room } = useRoomStore();
  const { soundEnabled, toggleSound } = useUiStore();

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8F5EC] flex flex-col">
        <Navbar onOpenAuth={onOpenAuth} />
        <main className="mx-auto flex flex-1 max-w-md items-center justify-center p-4">
          <div className="mv-panel w-full rounded-3xl p-7 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#202B46]">
              Sign In to View Profile
            </h1>
            <p className="text-sm text-[#788095]">
              Log in with your MetroVault account or start a guest session to view your profile
              settings.
            </p>
            <div className="flex gap-2 justify-center">
              <Link
                to="/login"
                className="btn rounded-xl bg-[#202B46] border-none text-white font-bold"
              >
                Log In
              </Link>
              <button
                onClick={onOpenAuth}
                className="btn rounded-xl bg-[#39BFA5] border-none text-white font-bold"
              >
                Guest Entry
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F5EC] flex flex-col">
      <Navbar onOpenAuth={onOpenAuth} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 space-y-6">
        <button
          onClick={() => navigate(-1)}
          className="btn btn-sm btn-ghost rounded-xl text-[#788095] hover:text-[#202B46] gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="mv-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE4D5] pb-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F8F5EC] border-2 border-[#39BFA5] text-4xl shadow-sm">
                {user.avatar}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl font-bold text-[#202B46]">
                    {user.displayName}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      user.isGuest
                        ? 'bg-[#FFC857]/35 text-[#202B46]'
                        : 'bg-[#39BFA5]/20 text-[#1B7D6A]'
                    }`}
                  >
                    {user.isGuest ? 'Guest Session' : 'Verified Account'}
                  </span>
                </div>
                <p className="text-sm text-[#788095] mt-0.5">
                  {user.email || 'Playing with temporary guest session'}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="btn btn-sm rounded-xl bg-[#FF806B]/15 hover:bg-[#FF806B]/25 border border-[#FF806B]/40 text-[#C9432F] font-bold gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#788095]">
                <ShieldCheck className="w-4 h-4 text-[#39BFA5]" />
                Session Details
              </div>
              <div className="text-sm font-semibold text-[#202B46]">
                User ID: <span className="font-mono text-xs text-[#788095]">{user.id}</span>
              </div>
              <div className="text-xs text-[#788095]">
                {user.isGuest
                  ? 'Guest sessions remain active for 7 days in your browser.'
                  : 'Authenticated via JWT session token.'}
              </div>
              {user.isGuest && (
                <Link
                  to="/register"
                  className="inline-block text-xs font-bold text-[#39BFA5] hover:underline pt-1"
                >
                  Upgrade to a registered account →
                </Link>
              )}
            </div>

            <div className="rounded-2xl bg-[#F8F5EC] border border-[#E6DFCE] p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#788095]">
                Tabletop Preferences
              </div>
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#202B46]">
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#39BFA5]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#788095]" />
                  )}
                  <span>Game Sound Effects</span>
                </div>
                <input
                  type="checkbox"
                  className="toggle toggle-secondary toggle-sm"
                  checked={soundEnabled}
                  onChange={toggleSound}
                />
              </label>
              <p className="text-xs text-[#788095]">
                Controls dice roll, token step, purchase, and victory audio cues.
              </p>
            </div>
          </div>

          {room && (
            <div className="rounded-2xl bg-[#39BFA5]/12 border border-[#39BFA5]/35 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1B7D6A]">
                  Active Room
                </div>
                <div className="text-sm font-bold text-[#202B46]">
                  Room {room.code} ({room.status})
                </div>
              </div>
              <Link
                to={room.status === 'IN_GAME' ? `/game/${room.code}` : `/room/${room.code}`}
                className="btn btn-sm rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
              >
                Return to Table
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
