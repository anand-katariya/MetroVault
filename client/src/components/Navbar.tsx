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
        ? 'bg-[#202B46] text-white shadow-sm'
        : 'text-[#788095] hover:text-[#202B46] hover:bg-[#EDE8DA]/70'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DFCE] bg-[#FFFFFF]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <MetroVaultLogo size={40} />
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-[#202B46]">
                Metro<span className="text-[#39BFA5]">Vault</span>
              </span>
              <span className="hidden sm:block text-[10px] font-bold uppercase tracking-widest text-[#788095]">
                Tabletop Property Trading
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
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-[#39BFA5]/12 border border-[#39BFA5]/30 px-3 py-1 text-xs font-bold text-[#202B46]">
              <span className="h-2 w-2 rounded-full bg-[#39BFA5] animate-pulse" />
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
            className="btn btn-sm btn-ghost rounded-xl text-[#788095] hover:text-[#202B46] hover:bg-[#F8F5EC]"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-xl bg-[#F8F5EC] border border-[#E6DFCE] hover:border-[#39BFA5] px-3 py-1.5 text-sm transition-colors"
              >
                <span className="text-base">{user.avatar}</span>
                <span className="font-bold text-[#202B46] max-w-[110px] truncate">
                  {user.displayName}
                </span>
                {user.isGuest && (
                  <span className="rounded-md bg-[#FFC857]/35 px-1.5 py-0.5 text-[10px] font-bold text-[#202B46]">
                    Guest
                  </span>
                )}
              </Link>
              {user.isGuest && onOpenAuth && (
                <button
                  onClick={onOpenAuth}
                  className="hidden sm:inline-flex btn btn-sm rounded-xl bg-[#39BFA5] hover:bg-[#2fa890] border-none text-white font-bold"
                >
                  Save Account
                </button>
              )}
              <button
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="btn btn-ghost btn-sm rounded-xl text-[#788095] hover:text-[#FF806B] hover:bg-[#FF806B]/10"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="hidden sm:inline-flex btn btn-sm btn-ghost rounded-xl text-[#202B46] hover:bg-[#F8F5EC] font-semibold"
              >
                Log In
              </Link>
              <button
                onClick={onOpenAuth}
                className="btn btn-sm rounded-xl bg-[#202B46] hover:bg-[#2f3e63] border-none text-white font-bold gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                <span>Play / Sign In</span>
              </button>
            </div>
          )}

          <Link
            to="/lobby"
            className="md:hidden btn btn-sm btn-ghost rounded-xl text-[#202B46]"
            title="Play Lobby"
          >
            <UserIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
