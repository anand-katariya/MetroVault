import { Link, useLocation } from 'react-router-dom';
import { Globe, LogIn, LogOut, Sparkles, User as UserIcon, Volume2, VolumeX } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useUiStore } from '../stores/uiStore';
import { sound } from '../services/sound';
import { MetroVaultLogo } from './Artwork';

export { MetroVaultLogo };

interface NavbarProps {
  onlinePlayers?: number;
  onOpenAuth?: () => void;
}

export function Navbar({ onlinePlayers, onOpenAuth }: NavbarProps) {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { soundEnabled, toggleSound } = useUiStore();

  const navLinkClass = (path: string) =>
    `px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
      location.pathname === path
        ? 'bg-[#714BE4] text-white shadow-sm'
        : 'text-[#9D94B3] hover:text-white hover:bg-[#2A223F]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#33294D] bg-[#14101D]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <MetroVaultLogo size={38} />
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                METRO<span className="text-[#8E6FF7]">VAULT</span>
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-[#9D94B3]">
                Global Property Game
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            <Link to="/" className={navLinkClass('/')}>
              Home
            </Link>
            <Link to="/maps" className={navLinkClass('/maps')}>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4" />
                Browse Maps
              </span>
            </Link>
            <Link to="/lobby" className={navLinkClass('/lobby')}>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Play Lobby
              </span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {typeof onlinePlayers === 'number' && (
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-[#211B31] border border-[#39C982]/30 px-3 py-1 text-xs font-semibold text-[#39C982]">
              <span className="h-2 w-2 rounded-full bg-[#39C982] animate-pulse" />
              <span>{onlinePlayers} online</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              toggleSound();
              sound.click();
            }}
            title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="btn btn-sm btn-ghost rounded-xl text-[#9D94B3] hover:text-white hover:bg-[#2A223F]"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-xl bg-[#211B31] border border-[#352B50] hover:border-[#714BE4] px-3 py-1.5 text-sm transition-colors"
              >
                <span className="text-base">{user.avatar}</span>
                <span className="font-semibold text-white max-w-[110px] truncate">
                  {user.displayName}
                </span>
                {user.isGuest && (
                  <span className="rounded bg-[#2A223F] px-1.5 py-0.5 text-[10px] font-semibold text-[#9D94B3]">
                    Guest
                  </span>
                )}
              </Link>
              {user.isGuest && onOpenAuth && (
                <button
                  onClick={onOpenAuth}
                  className="hidden sm:inline-flex btn btn-sm rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold"
                >
                  Account
                </button>
              )}
              <button
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="btn btn-ghost btn-sm rounded-xl text-[#9D94B3] hover:text-[#DE7448]"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="hidden sm:inline-flex btn btn-sm btn-ghost rounded-xl text-[#DDD7EA] hover:text-white font-semibold"
              >
                Log In
              </Link>
              <button
                onClick={onOpenAuth}
                className="btn btn-sm rounded-xl bg-[#714BE4] hover:bg-[#8561F2] border-none text-white font-bold gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </button>
            </div>
          )}

          <Link
            to="/lobby"
            className="md:hidden btn btn-sm btn-ghost rounded-xl text-white"
            title="Play Lobby"
          >
            <UserIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
