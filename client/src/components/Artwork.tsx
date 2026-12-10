import type { BoardSpaceType } from '@metrovault/shared';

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
        <linearGradient id="mvLogoGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8E6FF7" />
          <stop offset="100%" stopColor="#6542C7" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#mvLogoGrad)" />
      <rect
        x="7"
        y="7"
        width="34"
        height="34"
        rx="8"
        fill="#14101D"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1.5"
      />
      <path d="M14 31V21L19 18V31H14Z" fill="#DE7448" />
      <path d="M19 31V14L24 11L29 14V31H19Z" fill="#39C982" />
      <path d="M29 31V19L34 21V31H29Z" fill="#FFC857" />
      <circle cx="24" cy="21" r="2.6" fill="#FFFFFF" />
    </svg>
  );
}

export function PropertyCityArt({ accentColor }: { accentColor: string }) {
  return (
    <svg
      viewBox="0 0 280 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-20 rounded-xl bg-[#14101D] border border-[#352B50]"
    >
      <circle cx="236" cy="24" r="14" fill={accentColor} fillOpacity="0.25" />
      <path d="M16 72H264" stroke="#352B50" strokeWidth="2" strokeLinecap="round" />
      <rect x="34" y="38" width="24" height="34" rx="4" fill="#2A223F" />
      <rect x="64" y="24" width="30" height="48" rx="4" fill={accentColor} fillOpacity="0.85" />
      <rect x="100" y="14" width="38" height="58" rx="5" fill="#362B54" />
      <rect x="108" y="22" width="8" height="8" rx="1.5" fill="#FFC857" />
      <rect x="122" y="22" width="8" height="8" rx="1.5" fill="#8E6FF7" />
      <rect x="108" y="36" width="8" height="8" rx="1.5" fill="#39C982" />
      <rect x="122" y="36" width="8" height="8" rx="1.5" fill="#FFC857" />
      <rect x="144" y="28" width="30" height="44" rx="4" fill="#39C982" fillOpacity="0.75" />
      <rect x="180" y="20" width="34" height="52" rx="4" fill="#2A223F" />
      <rect x="220" y="40" width="24" height="32" rx="4" fill="#714BE4" fillOpacity="0.75" />
    </svg>
  );
}

export function SpecialSpaceBadge({
  type,
  name = '',
  size = 'sm',
}: {
  type: BoardSpaceType;
  name?: string;
  size?: 'sm' | 'lg';
}) {
  const cls = size === 'lg' ? 'w-10 h-10' : 'w-5 h-5 sm:w-7 sm:h-7';

  switch (type) {
    case 'START':
      return (
        <div className="flex flex-col items-center leading-none">
          <span className="font-display text-[9px] sm:text-xs font-extrabold tracking-tight text-[#86D94B]">
            START
          </span>
          <svg viewBox="0 0 32 20" className="w-5 h-3.5 sm:w-7 sm:h-4 mt-0.5" fill="none">
            <path d="M4 3L13 10L4 17V3Z" fill="#86D94B" />
            <path d="M16 3L25 10L16 17V3Z" fill="#86D94B" />
          </svg>
        </div>
      );
    case 'PRISON':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <rect x="4" y="4" width="24" height="24" rx="5" fill="#2B324B" stroke="#9AA4C6" strokeWidth="1.5" />
          <path
            d="M9 6V26M13.5 6V26M18.5 6V26M23 6V26"
            stroke="#D6DDF5"
            strokeWidth="2"
          />
        </svg>
      );
    case 'VACATION':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <path d="M6 25C10 21 22 21 26 25H6Z" fill="#E99E3A" />
          <path d="M16 22C16 16 15 13 13 10" stroke="#9C6644" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M13 10C9 9 7 12 7 14C10 13 12 12 13 10Z" fill="#39C982" />
          <path d="M13 10C17 7 21 9 22 12C18 12 15 11 13 10Z" fill="#39C982" />
          <circle cx="23" cy="7" r="2.8" fill="#FFC857" />
        </svg>
      );
    case 'GO_TO_PRISON':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <circle cx="16" cy="13" r="6" fill="#E4E7F2" />
          <circle cx="14" cy="12.5" r="1.2" fill="#14101D" />
          <circle cx="18" cy="12.5" r="1.2" fill="#14101D" />
          <path d="M13.5 18H18.5M10 23L22 27M22 23L10 27" stroke="#E4E7F2" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'TREASURE':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <rect x="4" y="10" width="24" height="16" rx="4" fill="#E99E3A" />
          <path d="M4 15H28" stroke="#995816" strokeWidth="2.5" />
          <rect x="13" y="12.5" width="6" height="5" rx="1.5" fill="#FFE082" />
          <path d="M6 10C6 7.8 8 6 11 6H21C24 6 26 7.8 26 10H6Z" fill="#F6B84E" />
        </svg>
      );
    case 'SURPRISE':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <path
            d="M11.5 11C11.5 8 13.7 6 16.5 6C19.5 6 21.5 7.8 21.5 10.3C21.5 12.6 19.7 13.8 18 14.9C16.7 15.8 16.2 16.6 16.2 18.2V19"
            stroke="#E47AE0"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="16.2" cy="24.5" r="2.3" fill="#E47AE0" />
        </svg>
      );
    case 'TAX':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <rect x="6" y="7" width="20" height="14" rx="3" fill="#3B425E" stroke="#9AA4C6" strokeWidth="1.5" />
          <text x="16" y="17" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="bold">
            $
          </text>
          <path d="M10 25L22 21" stroke="#E4E7F2" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'AIRPORT':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <path
            d="M25 14L17 15.5L13 8L10.5 8.5L13 16L8.5 17L7 15H5.5L7 18.5L5.5 22H7L8.5 20L13 21L10.5 24.5L13 25L17 19.5L25 18C26.2 17.7 27 17 27 16C27 15 26.2 14.3 25 14Z"
            fill="#C7CEE6"
          />
        </svg>
      );
    case 'UTILITY': {
      const lower = name.toLowerCase();
      if (lower.includes('gas') || lower.includes('power') || lower.includes('fiber')) {
        return (
          <svg viewBox="0 0 32 32" className={cls} fill="none">
            <path
              d="M17.5 5L9 17.5H15.5L14 27L23 14.5H16.5L17.5 5Z"
              fill="#FFC857"
            />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <path
            d="M16 6C16 6 10 13 10 18C10 21.3 12.7 24 16 24C19.3 24 22 21.3 22 18C22 13 16 6 16 6Z"
            fill="#38BDF8"
          />
        </svg>
      );
    }
    default:
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <path
            d="M16 6L18.8 12.4L25.5 13.2L20.5 17.8L21.9 24.5L16 21.1L10.1 24.5L11.5 17.8L6.5 13.2L13.2 12.4L16 6Z"
            fill="#39C982"
          />
        </svg>
      );
  }
}
