import { Link, useLocation } from 'react-router-dom';
import { Globe, LogIn, LogOut, Sparkles, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';

interface NavbarProps {
  onlinePlayers?: number;
  onOpenAuth?: () => void;
}

export function MetroVaultLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="mvGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B70E8" />
          <stop offset="100%" stopColor="#6542C7" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#mvGrad)" />
      <rect
        x="7"
        y="7"
        width="34"
        height="34"
        rx="8"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="2"
      />
      <path
        d="M15 31V18L24 13L33 18V31L24 36L15 31Z"
        fill="#130F1D"
        stroke="#39C982"
        strokeWidth="2"
      />
      <circle cx="24" cy="24" r="4" fill="#8B70E8" />
    </svg>
  );
}

export function Navbar({ onlinePlayers, onOpenAuth }: NavbarProps) {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const navLinkClass = (path: string) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'bg-[#6542C7]/30 text-white border border-[#8B70E8]/40'
        : 'text-[#AAA0BB] hover:text-white hover:bg-[#302448]/60'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#8B70E8]/20 bg-[#130F1D]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <MetroVaultLogo size={36} />
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                Metro<span className="text-[#8B70E8]">Vault</span>
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-widest text-[#AAA0BB]">
                Global Property Empire
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link to="/" className={navLinkClass('/')}>
              Home
            </Link>
            <Link to="/maps" className={navLinkClass('/maps')}>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Browse Maps
              </span>
            </Link>
            <Link to="/lobby" className={navLinkClass('/lobby')}>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Lobby
              </span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {typeof onlinePlayers === 'number' && (
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-[#211A32] border border-[#39C982]/30 px-3 py-1 text-xs font-medium text-[#39C982]">
              <span className="h-2 w-2 rounded-full bg-[#39C982] animate-pulse" />
              <span>{onlinePlayers} online</span>
            </div>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl bg-[#211A32] border border-[#8B70E8]/25 px-3 py-1.5 text-sm">
                <span>{user.avatar}</span>
                <span className="font-medium text-white max-w-[110px] truncate">
                  {user.displayName}
                </span>
                {user.isGuest && (
                  <span className="rounded bg-[#302448] px-1.5 py-0.5 text-[10px] text-[#AAA0BB]">
                    Guest
                  </span>
                )}
              </div>
              {user.isGuest && onOpenAuth && (
                <button
                  onClick={onOpenAuth}
                  className="btn btn-xs sm:btn-sm bg-[#6542C7] hover:bg-[#8B70E8] border-none text-white"
                >
                  Account
                </button>
              )}
              <button
                onClick={logout}
                title="Sign out"
                className="btn btn-ghost btn-sm text-[#AAA0BB] hover:text-white"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="btn btn-sm bg-[#6542C7] hover:bg-[#8B70E8] border-none text-white gap-1.5"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}

          <Link
            to="/lobby"
            className="md:hidden btn btn-sm btn-ghost text-[#AAA0BB]"
            title="Play"
          >
            <UserIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
