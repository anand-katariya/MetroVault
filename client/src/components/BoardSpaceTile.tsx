import { motion, useReducedMotion } from 'framer-motion';
import type {
  BoardSpaceConfig,
  OwnedPropertyState,
  PlayerState,
} from '@metrovault/shared';
import { COLOR_GROUP_HEX } from '@metrovault/shared';
import { CountryBadge } from './CountryBadge';
import { SpecialSpaceBadge } from './Artwork';

interface BoardSpaceTileProps {
  space: BoardSpaceConfig;
  owned?: OwnedPropertyState;
  owner?: PlayerState;
  playersHere: PlayerState[];
  movingPlayerId: string | null;
  isCurrentTarget?: boolean;
  isHighlighted?: boolean;
  edge: 'bottom' | 'left' | 'top' | 'right' | 'corner';
  gridStyle: React.CSSProperties;
  onSelect: (spaceIndex: number) => void;
}

const SPECIAL_TILE_BG: Record<string, string> = {
  START: 'bg-[#E9F9F5] border-[#39BFA5]/55',
  PRISON: 'bg-[#FFF7E2] border-[#FFC857]/65',
  VACATION: 'bg-[#EAF8F6] border-[#39BFA5]/50',
  GO_TO_PRISON: 'bg-[#FFF0ED] border-[#FF806B]/60',
  TREASURE: 'bg-[#F3EFFE] border-[#A994F5]/55',
  SURPRISE: 'bg-[#FFF7E2] border-[#FFC857]/60',
  TAX: 'bg-[#FFF0ED] border-[#FF806B]/45',
  SPECIAL_EVENT: 'bg-[#E9F9F5] border-[#39BFA5]/45',
};

const MULTI_TOKEN_OFFSETS: Array<[number, number]> = [
  [-7, -5],
  [7, -5],
  [-7, 6],
  [7, 6],
  [0, -9],
  [0, 9],
  [-10, 0],
  [10, 0],
];

export function BoardSpaceTile({
  space,
  owned,
  owner,
  playersHere,
  movingPlayerId,
  isCurrentTarget,
  isHighlighted,
  edge,
  gridStyle,
  onSelect,
}: BoardSpaceTileProps) {
  const prefersReduced = useReducedMotion();
  const colorHex = space.property ? COLOR_GROUP_HEX[space.property.colorGroup] : null;
  const isCorner = edge === 'corner';
  const tileBg =
    SPECIAL_TILE_BG[space.type] ?? 'bg-[#FFFFFF] border-[#E3DCCB] hover:border-[#202B46]/40';

  return (
    <button
      type="button"
      onClick={() => onSelect(space.index)}
      style={{
        ...gridStyle,
        boxShadow: isHighlighted
          ? '0 0 0 3px #FFC857, 0 8px 20px rgba(255, 200, 87, 0.45)'
          : owner
          ? `inset 0 0 0 2px ${owner.tokenColor}`
          : isCurrentTarget
          ? '0 0 0 2px #39BFA5'
          : undefined,
      }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-1 text-left shadow-tile transition-transform hover:z-20 hover:scale-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#39BFA5] ${tileBg} ${
        owned?.isMortgaged ? 'opacity-65' : ''
      } ${isHighlighted ? 'z-20' : ''}`}
    >
      {/* Color group header bar */}
      {colorHex && (
        <div
          className="h-1.5 sm:h-2 w-full rounded-md shrink-0"
          style={{ backgroundColor: colorHex }}
        />
      )}

      {/* Center Content */}
      <div className="flex flex-col items-center justify-center flex-1 px-0.5 text-center leading-tight">
        {space.property?.countryCode ? (
          <div className="mb-0.5 flex items-center justify-center">
            <CountryBadge code={space.property.countryCode} />
          </div>
        ) : (
          <div className="mb-0.5 flex items-center justify-center">
            <SpecialSpaceBadge type={space.type} size={isCorner ? 'sm' : 'sm'} />
          </div>
        )}

        <span
          className={`font-bold tracking-tight text-[#202B46] line-clamp-2 ${
            isCorner ? 'text-[8.5px] sm:text-[10.5px]' : 'text-[6.8px] sm:text-[9px]'
          }`}
        >
          {space.name}
        </span>

        {isCorner && space.subtitle && (
          <span className="hidden sm:block text-[8px] font-semibold text-[#788095] mt-0.5">
            {space.subtitle}
          </span>
        )}
      </div>

      {/* Footer: Price / Tax / Mortgage */}
      <div className="flex items-center justify-center gap-0.5 shrink-0">
        {space.property && (
          <span className="rounded-md bg-[#F8F5EC] border border-[#E6DFCE] px-1 py-[1px] text-[6.8px] sm:text-[8.5px] font-extrabold text-[#202B46]">
            ${space.property.price}
          </span>
        )}
        {space.taxAmount && (
          <span className="rounded-md bg-[#FF806B]/18 px-1 py-[1px] text-[6.8px] sm:text-[8.5px] font-extrabold text-[#C9432F]">
            -${space.taxAmount}
          </span>
        )}
        {owned?.isMortgaged && (
          <span className="rounded bg-[#FFC857] px-1 text-[6.5px] font-extrabold text-[#202B46]">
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
              className="h-2.5 w-2.5 rounded-sm bg-[#FF806B] border border-white shadow-sm"
            />
          ) : (
            Array.from({ length: owned.houses }).map((_, idx) => (
              <span
                key={idx}
                className="h-1.5 w-1.5 rounded-full bg-[#39BFA5] border border-white"
              />
            ))
          )}
        </div>
      )}

      {/* Owner dot */}
      {owner && (
        <span
          title={`Owned by ${owner.name}`}
          className="absolute bottom-1 left-1 h-2 w-2 rounded-full border border-white shadow-sm"
          style={{ backgroundColor: owner.tokenColor }}
        />
      )}

      {/* Non-overlapping Player Tokens */}
      {playersHere.length > 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {playersHere.map((p, idx) => {
            const [ox, oy] =
              playersHere.length === 1
                ? [0, 0]
                : MULTI_TOKEN_OFFSETS[idx % MULTI_TOKEN_OFFSETS.length];
            const isHopping = movingPlayerId === p.id;
            return (
              <motion.div
                key={p.id}
                layoutId={`board-token-${p.id}`}
                initial={false}
                animate={
                  prefersReduced
                    ? { x: ox, y: oy, scale: 1 }
                    : isHopping
                    ? { x: ox, y: [oy, oy - 10, oy], scale: [1, 1.18, 1] }
                    : { x: ox, y: oy, scale: 1 }
                }
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : isHopping
                    ? { duration: 0.14, ease: 'easeOut' }
                    : { type: 'spring', stiffness: 420, damping: 28 }
                }
                title={`${p.name}${p.inPrison ? ' (In Prison)' : ''}`}
                style={{
                  backgroundColor: p.tokenColor,
                }}
                className="absolute flex h-4 w-4 sm:h-6 sm:w-6 items-center justify-center rounded-full border-2 border-white text-[9px] sm:text-xs shadow-token"
              >
                {p.avatar}
              </motion.div>
            );
          })}
        </div>
      )}
    </button>
  );
}
