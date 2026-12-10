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
      <div className="min-h-screen bg-[#14101D] flex flex-col">
        <Navbar onOpenAuth={onOpenAuth} />
        <main className="mx-auto flex flex-1 max-w-md items-center justify-center p-4">
          <div className="mv-panel w-full rounded-2xl p-7 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-white">
              Sign In to View Profile
            </h1>
            <p className="text-sm text-[#9D94B3]">
              Log in with your MetroVault account or start a guest session to view your profile
              settings.
            </p>
            <div className="flex gap-2 justify-center">
              <Link
                to="/login"
                className="btn rounded-xl bg-[#714BE4] border-none text-white font-bold"
              >
                Log In
              </Link>
              <button
                onClick={onOpenAuth}
                className="btn rounded-xl bg-[#39C982] border-none text-[#091B12] font-bold"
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
    <div className="min-h-screen bg-[#14101D] flex flex-col">
      <Navbar onOpenAuth={onOpenAuth} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 space-y-6">
        <button
          onClick={() => navigate(-1)}
          className="btn btn-sm btn-ghost rounded-xl text-[#9D94B3] hover:text-white gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="mv-panel rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#33294D] pb-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#14101D] border-2 border-[#714BE4] text-4xl">
                {user.avatar}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl font-bold text-white">
                    {user.displayName}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      user.isGuest
                        ? 'bg-[#2A223F] text-[#9D94B3]'
                        : 'bg-[#39C982]/20 text-[#39C982]'
                    }`}
                  >
                    {user.isGuest ? 'Guest Session' : 'Verified Account'}
                  </span>
                </div>
                <p className="text-sm text-[#9D94B3] mt-0.5">
                  {user.email || 'Playing with temporary guest session'}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="btn btn-sm rounded-xl bg-[#DE7448]/20 hover:bg-[#DE7448]/35 border border-[#DE7448]/40 text-[#FF9B7D] font-bold gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8E6FF7]">
                <ShieldCheck className="w-4 h-4 text-[#39C982]" />
                Session Details
              </div>
              <div className="text-sm font-semibold text-white">
                User ID: <span className="font-mono text-xs text-[#9D94B3]">{user.id}</span>
              </div>
              <div className="text-xs text-[#9D94B3]">
                {user.isGuest
                  ? 'Guest sessions remain active for 7 days in your browser.'
                  : 'Authenticated via JWT session token.'}
              </div>
              {user.isGuest && (
                <Link
                  to="/register"
                  className="inline-block text-xs font-bold text-[#39C982] hover:underline pt-1"
                >
                  Upgrade to a registered account →
                </Link>
              )}
            </div>

            <div className="rounded-xl bg-[#14101D] border border-[#352B50] p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8E6FF7]">
                Audio Preferences
              </div>
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#39C982]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#9D94B3]" />
                  )}
                  <span>Game Sound Effects</span>
                </div>
                <input
                  type="checkbox"
                  className="toggle toggle-primary toggle-sm"
                  checked={soundEnabled}
                  onChange={toggleSound}
                />
              </label>
              <p className="text-xs text-[#9D94B3]">
                Controls dice roll, token step, purchase, and victory audio cues.
              </p>
            </div>
          </div>

          {room && (
            <div className="rounded-xl bg-[#714BE4]/15 border border-[#8E6FF7]/35 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#8E6FF7]">
                  Active Room
                </div>
                <div className="text-sm font-bold text-white">
                  Room {room.code} ({room.status})
                </div>
              </div>
              <Link
                to={room.status === 'IN_GAME' ? `/game/${room.code}` : `/room/${room.code}`}
                className="btn btn-sm rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold"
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
