import type { BoardSpaceType } from '@metrovault/shared';

export function MetroVaultLogo({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <rect x="3" y="4" width="42" height="42" rx="13" fill="#202B46" />
      <rect x="3" y="2" width="42" height="40" rx="13" fill="#273659" />
      <rect
        x="7.5"
        y="6.5"
        width="33"
        height="31"
        rx="9"
        fill="#F8F5EC"
        stroke="#39BFA5"
        strokeWidth="2.2"
      />
      {/* Isometric building silhouette */}
      <path d="M14 29V20L19 17V29H14Z" fill="#FF806B" />
      <path d="M19 29V13L24 10L29 13V29H19Z" fill="#39BFA5" />
      <path d="M29 29V18L34 20V29H29Z" fill="#FFC857" />
      <rect x="22" y="16" width="4" height="4" rx="1" fill="#FFFFFF" />
      <rect x="22" y="22" width="4" height="7" rx="1" fill="#202B46" />
      <circle cx="33" cy="13" r="3" fill="#A994F5" />
    </svg>
  );
}

export function PropertyCityArt({ accentColor }: { accentColor: string }) {
  return (
    <svg
      viewBox="0 0 280 86"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-20 rounded-xl bg-[#F8F5EC] border border-[#E8E2D2]"
    >
      <circle cx="236" cy="24" r="14" fill="#FFC857" fillOpacity="0.45" />
      <path d="M16 74H264" stroke="#DCD4C0" strokeWidth="2" strokeLinecap="round" />
      <rect x="32" y="38" width="26" height="36" rx="4" fill="#FFFFFF" stroke="#DCD4C0" />
      <rect x="64" y="24" width="32" height="50" rx="5" fill={accentColor} fillOpacity="0.88" />
      <rect x="102" y="14" width="38" height="60" rx="5" fill="#202B46" />
      <rect x="110" y="22" width="8" height="8" rx="1.5" fill="#FFC857" />
      <rect x="124" y="22" width="8" height="8" rx="1.5" fill="#F8F5EC" />
      <rect x="110" y="36" width="8" height="8" rx="1.5" fill="#39BFA5" />
      <rect x="124" y="36" width="8" height="8" rx="1.5" fill="#FFC857" />
      <rect x="146" y="30" width="30" height="44" rx="5" fill="#39BFA5" fillOpacity="0.85" />
      <rect x="182" y="20" width="34" height="54" rx="5" fill="#FFFFFF" stroke="#DCD4C0" />
      <rect x="190" y="29" width="7" height="7" rx="1.5" fill={accentColor} />
      <rect x="201" y="29" width="7" height="7" rx="1.5" fill="#A994F5" />
      <rect x="222" y="42" width="24" height="32" rx="4" fill="#FF806B" fillOpacity="0.85" />
    </svg>
  );
}

export function SpecialSpaceBadge({
  type,
  size = 'sm',
}: {
  type: BoardSpaceType;
  size?: 'sm' | 'lg';
}) {
  const cls = size === 'lg' ? 'w-11 h-11' : 'w-5 h-5 sm:w-6 sm:h-6';

  switch (type) {
    case 'START':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <circle cx="16" cy="16" r="14" fill="#39BFA5" />
          <path
            d="M11 16H21M21 16L16.5 11.5M21 16L16.5 20.5"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'PRISON':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <rect x="3" y="4" width="26" height="24" rx="6" fill="#FFC857" />
          <path
            d="M10 9V23M16 9V23M22 9V23M7 13H25M7 19H25"
            stroke="#202B46"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'VACATION':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <circle cx="16" cy="16" r="14" fill="#39BFA5" fillOpacity="0.2" />
          <circle cx="21" cy="10" r="4" fill="#FFC857" />
          <path
            d="M7 22C10 19 14 19 16 21C18 23 22 23 25 20"
            stroke="#39BFA5"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M13 21V11M13 11C10 11 8 13 8 15H18C18 13 16 11 13 11Z" fill="#FF806B" />
        </svg>
      );
    case 'GO_TO_PRISON':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <circle cx="16" cy="16" r="14" fill="#FF806B" />
          <path
            d="M16 9V17M16 21.5V22"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'TREASURE':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <path d="M6 12L11 6H21L26 12L16 26L6 12Z" fill="#A994F5" />
          <path d="M11 6L16 12L21 6M6 12H26M16 12V26" stroke="#FFFFFF" strokeWidth="1.6" />
        </svg>
      );
    case 'SURPRISE':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <circle cx="16" cy="16" r="14" fill="#FFC857" />
          <path
            d="M17.5 7L10 17.5H16L14.5 25L22 14.5H16L17.5 7Z"
            fill="#202B46"
          />
        </svg>
      );
    case 'TAX':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <rect x="6" y="5" width="20" height="22" rx="4" fill="#FF806B" fillOpacity="0.18" stroke="#FF806B" strokeWidth="2" />
          <path d="M11 12H21M11 16H19M11 20H16" stroke="#202B46" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'AIRPORT':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <circle cx="16" cy="16" r="14" fill="#A994F5" fillOpacity="0.2" />
          <path
            d="M24 14L17 15.5L13 8.5L10.5 9L13 16L8.5 17L7 15H5.5L7 18.5L5.5 22H7L8.5 20L13 21L10.5 24.5L13 25L17 19.5L24 18C25.2 17.7 26 17 26 16C26 15 25.2 14.3 24 14Z"
            fill="#202B46"
          />
        </svg>
      );
    case 'UTILITY':
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <circle cx="16" cy="16" r="14" fill="#39BFA5" fillOpacity="0.18" />
          <path
            d="M16 6C16 6 10 13 10 18C10 21.3 12.7 24 16 24C19.3 24 22 21.3 22 18C22 13 16 6 16 6Z"
            fill="#39BFA5"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" className={cls} fill="none">
          <circle cx="16" cy="16" r="13" fill="#39BFA5" />
          <path
            d="M16 8L18.5 13.5L24 14.2L20 18L21 23.5L16 20.8L11 23.5L12 18L8 14.2L13.5 13.5L16 8Z"
            fill="#FFFFFF"
          />
        </svg>
      );
  }
}
