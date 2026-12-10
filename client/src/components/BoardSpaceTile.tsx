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

const MULTI_TOKEN_OFFSETS: Array<[number, number]> = [
  [-8, -5],
  [8, -5],
  [-8, 6],
  [8, 6],
  [0, -9],
  [0, 9],
  [-11, 0],
  [11, 0],
];

function getTileBackground(space: BoardSpaceConfig, owner?: PlayerState): React.CSSProperties {
  if (owner) {
    return {
      background: `linear-gradient(160deg, ${owner.tokenColor}55 0%, #241D37 78%)`,
    };
  }
  if (space.type === 'UTILITY') {
    return {
      background: 'linear-gradient(160deg, #1B4F66 0%, #1C273D 100%)',
    };
  }
  if (space.type === 'TREASURE') {
    return {
      background: 'linear-gradient(160deg, #3A2724 0%, #241C35 100%)',
    };
  }
  if (space.type === 'SURPRISE') {
    return {
      background: 'linear-gradient(160deg, #3A223D 0%, #231B34 100%)',
    };
  }
  if (space.property) {
    const hex = COLOR_GROUP_HEX[space.property.colorGroup];
    return {
      background: `linear-gradient(180deg, ${hex}26 0%, #251E38 65%, #1E182E 100%)`,
    };
  }
  return {
    background: 'linear-gradient(160deg, #251F38 0%, #1C172B 100%)',
  };
}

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
  const isCorner = edge === 'corner';
  const isHorizontalEdge = edge === 'left' || edge === 'right';
  const colorHex = space.property ? COLOR_GROUP_HEX[space.property.colorGroup] : null;

  const priceTag = space.property ? (
    <span className="rounded bg-[#14101D]/65 px-1 py-[1px] text-[7px] sm:text-[9px] font-bold text-[#DDD7EA] leading-none shrink-0">
      {space.property.price}$
    </span>
  ) : space.taxAmount ? (
    <span className="rounded bg-[#DE7448]/25 px-1 py-[1px] text-[7px] sm:text-[9px] font-bold text-[#FF9B7D] leading-none shrink-0">
      {space.taxAmount}$
    </span>
  ) : null;

  const visualMarker = space.property?.countryCode ? (
    <CountryBadge code={space.property.countryCode} size="xs" />
  ) : (
    <SpecialSpaceBadge type={space.type} name={space.name} />
  );

  const buildingsBadge =
    owned && owned.houses > 0 ? (
      <div className="flex items-center gap-0.5">
        {owned.houses === 5 ? (
          <span
            title="Hotel"
            className="h-2 w-2.5 sm:h-2.5 sm:w-3 rounded-sm bg-[#DE7448] border border-white/80 shadow"
          />
        ) : (
          Array.from({ length: owned.houses }).map((_, idx) => (
            <span
              key={idx}
              className="h-1.5 w-1.5 rounded-full bg-[#39C982] border border-white/70"
            />
          ))
        )}
      </div>
    ) : null;

  return (
    <button
      type="button"
      onClick={() => onSelect(space.index)}
      style={{
        ...gridStyle,
        ...getTileBackground(space, owner),
        boxShadow: isHighlighted
          ? '0 0 0 2.5px #FFC857, 0 0 18px rgba(255, 200, 87, 0.55)'
          : owner
          ? `inset 0 0 0 2px ${owner.tokenColor}`
          : isCurrentTarget
          ? 'inset 0 0 0 1.5px #8E6FF7'
          : undefined,
      }}
      className={`group relative flex overflow-hidden rounded-lg border border-[#352B50] p-1 text-center transition-transform hover:z-20 hover:scale-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8E6FF7] ${
        owned?.isMortgaged ? 'opacity-60' : ''
      } ${isHighlighted ? 'z-20' : ''} ${
        isHorizontalEdge
          ? edge === 'left'
            ? 'flex-row items-center justify-between gap-0.5'
            : 'flex-row-reverse items-center justify-between gap-0.5'
          : edge === 'bottom'
          ? 'flex-col-reverse items-center justify-between'
          : 'flex-col items-center justify-between'
      }`}
    >
      {/* Subtle group color bar on owned/city edge */}
      {colorHex && !owner && (
        <span
          className={`pointer-events-none absolute ${
            edge === 'top'
              ? 'bottom-0 inset-x-0 h-[3px]'
              : edge === 'bottom'
              ? 'top-0 inset-x-0 h-[3px]'
              : edge === 'left'
              ? 'right-0 inset-y-0 w-[3px]'
              : 'left-0 inset-y-0 w-[3px]'
          }`}
          style={{ backgroundColor: colorHex }}
        />
      )}

      {/* Owner solid colored banner strip */}
      {owner && (
        <span
          className={`pointer-events-none absolute ${
            edge === 'top'
              ? 'top-0 inset-x-0 h-1.5'
              : edge === 'bottom'
              ? 'bottom-0 inset-x-0 h-1.5'
              : edge === 'left'
              ? 'left-0 inset-y-0 w-1.5'
              : 'right-0 inset-y-0 w-1.5'
          }`}
          style={{ backgroundColor: owner.tokenColor }}
        />
      )}

      {/* Corner Tile Layout */}
      {isCorner ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-0.5">
          <SpecialSpaceBadge type={space.type} name={space.name} />
          {space.type !== 'START' && (
            <span className="text-[7.5px] sm:text-[10px] font-bold text-white leading-tight">
              {space.name}
            </span>
          )}
          {space.type === 'PRISON' && (
            <span className="hidden sm:block text-[7.5px] text-[#9D94B3] leading-none">
              Passing by
            </span>
          )}
        </div>
      ) : (
        <>
          {/* Outer Price / Mortgage */}
          <div className="flex items-center justify-center gap-0.5 shrink-0">
            {priceTag}
            {owned?.isMortgaged && (
              <span className="rounded bg-[#FFC857] px-1 text-[6.5px] font-extrabold text-[#14101D]">
                M
              </span>
            )}
          </div>

          {/* Center Name + Houses */}
          <div className="flex flex-col items-center justify-center min-w-0 px-0.5">
            <span className="text-[6.5px] sm:text-[9px] font-semibold text-white leading-tight line-clamp-2">
              {space.name}
            </span>
            {buildingsBadge}
          </div>

          {/* Inner Circular Flag or Icon */}
          <div className="flex items-center justify-center shrink-0">{visualMarker}</div>
        </>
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
                style={{ backgroundColor: p.tokenColor }}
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
