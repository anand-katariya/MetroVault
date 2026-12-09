import { motion } from 'framer-motion';
import type {
  BoardSpaceConfig,
  OwnedPropertyState,
  PlayerState,
} from '@metrovault/shared';
import { COLOR_GROUP_HEX } from '@metrovault/shared';
import { CountryBadge } from './CountryBadge';

interface BoardSpaceTileProps {
  space: BoardSpaceConfig;
  owned?: OwnedPropertyState;
  owner?: PlayerState;
  playersHere: PlayerState[];
  isCurrentTarget?: boolean;
  edge: 'bottom' | 'left' | 'top' | 'right' | 'corner';
  gridStyle: React.CSSProperties;
  onSelect: (spaceIndex: number) => void;
}

const SPECIAL_STYLE: Record<string, string> = {
  START: 'from-[#39C982]/25 to-[#211A32] border-[#39C982]/40',
  PRISON: 'from-amber-500/20 to-[#211A32] border-amber-500/40',
  VACATION: 'from-sky-500/20 to-[#211A32] border-sky-400/40',
  GO_TO_PRISON: 'from-[#ED5B70]/25 to-[#211A32] border-[#ED5B70]/45',
  TREASURE: 'from-purple-500/25 to-[#211A32] border-purple-400/35',
  SURPRISE: 'from-pink-500/25 to-[#211A32] border-pink-400/35',
  TAX: 'from-rose-500/20 to-[#211A32] border-rose-400/35',
  SPECIAL_EVENT: 'from-teal-500/20 to-[#211A32] border-teal-400/35',
};

export function BoardSpaceTile({
  space,
  owned,
  owner,
  playersHere,
  isCurrentTarget,
  edge,
  gridStyle,
  onSelect,
}: BoardSpaceTileProps) {
  const colorHex = space.property ? COLOR_GROUP_HEX[space.property.colorGroup] : null;
  const isCorner = edge === 'corner';
  const specialGradient = SPECIAL_STYLE[space.type] ?? 'from-[#302448]/80 to-[#211A32] border-[#8B70E8]/25';

  return (
    <button
      type="button"
      onClick={() => onSelect(space.index)}
      style={{
        ...gridStyle,
        boxShadow: owner
          ? `inset 0 0 0 2px ${owner.tokenColor}`
          : isCurrentTarget
          ? '0 0 14px rgba(139, 112, 232, 0.7)'
          : undefined,
      }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-lg border bg-gradient-to-b p-1 text-left transition-transform hover:z-20 hover:scale-[1.04] focus:outline-none ${specialGradient} ${
        owned?.isMortgaged ? 'opacity-65' : ''
      }`}
    >
      {/* Color group strip */}
      {colorHex && (
        <div
          className="h-1.5 sm:h-2 w-full rounded-sm shrink-0"
          style={{ backgroundColor: colorHex }}
        />
      )}

      {/* Header: Flag or Icon + Name */}
      <div className="flex flex-col items-center justify-center flex-1 px-0.5 text-center leading-tight">
        {space.property?.countryCode ? (
          <div className="mb-0.5 flex items-center justify-center">
            <CountryBadge code={space.property.countryCode} />
          </div>
        ) : space.icon ? (
          <span className={isCorner ? 'text-base sm:text-xl' : 'text-xs sm:text-sm'}>
            {space.icon}
          </span>
        ) : null}

        <span
          className={`font-semibold tracking-tight text-white line-clamp-2 ${
            isCorner ? 'text-[9px] sm:text-[11px]' : 'text-[7px] sm:text-[9.5px]'
          }`}
        >
          {space.name}
        </span>

        {isCorner && space.subtitle && (
          <span className="hidden sm:block text-[8px] text-[#AAA0BB] mt-0.5">
            {space.subtitle}
          </span>
        )}
      </div>

      {/* Price / Tax / Buildings footer */}
      <div className="flex items-center justify-center gap-0.5 shrink-0">
        {space.property && (
          <span className="rounded bg-[#130F1D]/80 px-1 py-[1px] text-[7px] sm:text-[9px] font-bold text-[#AAA0BB]">
            ${space.property.price}
          </span>
        )}
        {space.taxAmount && (
          <span className="rounded bg-[#ED5B70]/20 px-1 py-[1px] text-[7px] sm:text-[9px] font-bold text-[#ED5B70]">
            -${space.taxAmount}
          </span>
        )}
        {owned?.isMortgaged && (
          <span className="rounded bg-amber-500/30 px-1 text-[7px] font-bold text-amber-300">
            M
          </span>
        )}
      </div>

      {/* Houses / Hotel */}
      {owned && owned.houses > 0 && (
        <div className="absolute top-2.5 right-1 flex gap-0.5">
          {owned.houses === 5 ? (
            <span
              title="Hotel"
              className="h-2.5 w-2.5 rounded-sm bg-[#ED5B70] border border-white/70 shadow"
            />
          ) : (
            Array.from({ length: owned.houses }).map((_, idx) => (
              <span
                key={idx}
                className="h-1.5 w-1.5 rounded-full bg-[#39C982] border border-white/60"
              />
            ))
          )}
        </div>
      )}

      {/* Owner dot */}
      {owner && (
        <span
          title={`Owned by ${owner.name}`}
          className="absolute bottom-1 left-1 h-2 w-2 rounded-full border border-white/80"
          style={{ backgroundColor: owner.tokenColor }}
        />
      )}

      {/* Player Tokens */}
      {playersHere.length > 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-0.5">
          {playersHere.map((p) => (
            <motion.div
              key={p.id}
              layoutId={`token-${p.id}`}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              title={`${p.name}${p.inPrison ? ' (In Prison)' : ''}`}
              style={{
                backgroundColor: p.tokenColor,
                boxShadow: '0 2px 8px rgba(0,0,0,0.75)',
              }}
              className="flex h-4 w-4 sm:h-6 sm:w-6 items-center justify-center rounded-full border-2 border-white text-[9px] sm:text-xs"
            >
              {p.avatar}
            </motion.div>
          ))}
        </div>
      )}
    </button>
  );
}
