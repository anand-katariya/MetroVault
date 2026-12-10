import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface PlayerTokenProps {
  color: string;
  avatar: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isActiveTurn?: boolean;
  isMoving?: boolean;
  isLanding?: boolean;
  hopTick?: number;
  inPrison?: boolean;
  showAvatarOnPawn?: boolean;
}

const SIZE_MAP = {
  xs: { w: 20, h: 26, avatarCls: 'text-[7px]' },
  sm: { w: 24, h: 31, avatarCls: 'text-[9px]' },
  md: { w: 32, h: 40, avatarCls: 'text-[11px]' },
  lg: { w: 38, h: 48, avatarCls: 'text-xs' },
};

export function PlayerToken({
  color,
  avatar,
  name,
  size = 'sm',
  isActiveTurn = false,
  isMoving = false,
  isLanding = false,
  hopTick = 0,
  inPrison = false,
  showAvatarOnPawn = true,
}: PlayerTokenProps) {
  const prefersReduced = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const dims = SIZE_MAP[size];

  const pawnAnimation = prefersReduced
    ? { y: 0, scaleX: 1, scaleY: 1 }
    : isMoving
    ? {
        y: [0, -11, -2],
        scaleX: [1, 0.92, 1.04],
        scaleY: [1, 1.09, 0.96],
      }
    : isLanding
    ? {
        y: [-6, 1, 0],
        scaleX: [0.94, 1.2, 0.95, 1],
        scaleY: [1.08, 0.82, 1.05, 1],
      }
    : isActiveTurn
    ? {
        y: [0, -2.5, 0],
        scaleX: 1,
        scaleY: 1,
      }
    : {
        y: [0, -0.8, 0],
        scaleX: 1,
        scaleY: 1,
      };

  const pawnTransition = prefersReduced
    ? { duration: 0 }
    : isMoving
    ? { duration: 0.11, ease: 'easeOut' as const }
    : isLanding
    ? { duration: 0.34, ease: 'easeOut' as const }
    : isActiveTurn
    ? { duration: 2.1, repeat: Infinity, ease: 'easeInOut' as const }
    : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const };

  const shadowAnimation = prefersReduced
    ? { scale: 1, opacity: 0.45 }
    : isMoving
    ? { scale: [1, 0.65, 0.85], opacity: [0.45, 0.2, 0.35] }
    : isLanding
    ? { scale: [0.75, 1.18, 1], opacity: [0.25, 0.55, 0.45] }
    : isActiveTurn
    ? { scale: [1, 0.9, 1], opacity: [0.48, 0.36, 0.48] }
    : { scale: 1, opacity: 0.4 };

  return (
    <div
      title={name ? `${name}${inPrison ? ' (In Prison)' : ''}` : undefined}
      className="relative inline-flex flex-col items-center justify-end select-none"
      style={{ width: dims.w, height: dims.h + 4 }}
    >
      {/* Active turn glowing base ring */}
      {isActiveTurn && (
        <motion.span
          animate={
            prefersReduced
              ? { opacity: 0.8, scale: 1 }
              : { opacity: [0.45, 0.9, 0.45], scale: [0.95, 1.12, 0.95] }
          }
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{
            borderColor: color,
            boxShadow: `0 0 10px ${color}`,
          }}
          className="pointer-events-none absolute -bottom-0.5 h-2.5 w-[90%] rounded-full border-2"
        />
      )}

      {/* Ground Shadow */}
      <motion.span
        key={isMoving ? `sh-${hopTick}` : 'sh-idle'}
        animate={shadowAnimation}
        transition={
          prefersReduced
            ? { duration: 0 }
            : isMoving
            ? { duration: 0.11 }
            : isLanding
            ? { duration: 0.34 }
            : { duration: 2.1, repeat: isActiveTurn ? Infinity : 0, ease: 'easeInOut' }
        }
        className="pointer-events-none absolute bottom-0 h-1.5 w-[78%] rounded-full bg-black/80 blur-[2px]"
      />

      {/* 3D Tabletop Pawn SVG */}
      <motion.div
        key={isMoving ? `hop-${hopTick}` : isLanding ? 'land' : 'idle'}
        animate={pawnAnimation}
        transition={pawnTransition}
        style={{ transformOrigin: '50% 92%' }}
        className="relative flex items-center justify-center"
      >
        <svg
          width={dims.w}
          height={dims.h}
          viewBox="0 0 40 50"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
        >
          <defs>
            <linearGradient id={`body-${uid}`} x1="8" y1="8" x2="34" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
              <stop offset="35%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor="#0F0B1A" stopOpacity="0.45" />
            </linearGradient>
            <radialGradient id={`head-${uid}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="42%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor="#14101D" stopOpacity="0.42" />
            </radialGradient>
          </defs>

          {/* Pedestal Base */}
          <ellipse cx="20" cy="44" rx="14" ry="4.5" fill={color} />
          <ellipse cx="20" cy="44" rx="14" ry="4.5" fill={`url(#body-${uid})`} />
          <ellipse
            cx="20"
            cy="43"
            rx="13.5"
            ry="4"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.4"
          />

          {/* Flared Pawn Body */}
          <path
            d="M14 23C14 29 10 38 8.5 42.5C13 44.8 27 44.8 31.5 42.5C30 38 26 29 26 23H14Z"
            fill={color}
          />
          <path
            d="M14 23C14 29 10 38 8.5 42.5C13 44.8 27 44.8 31.5 42.5C30 38 26 29 26 23H14Z"
            fill={`url(#body-${uid})`}
          />
          <path
            d="M14 23C14 29 10 38 8.5 42.5C13 44.8 27 44.8 31.5 42.5C30 38 26 29 26 23"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1.2"
          />

          {/* Collar Ring */}
          <rect
            x="12"
            y="20.5"
            width="16"
            height="3.8"
            rx="1.9"
            fill={color}
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1.1"
          />

          {/* Rounded 3D Head */}
          <circle cx="20" cy="12.5" r="9.5" fill={color} />
          <circle
            cx="20"
            cy="12.5"
            r="9.5"
            fill={`url(#head-${uid})`}
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.5"
          />
          {/* Specular Shine */}
          <ellipse
            cx="16.5"
            cy="8.5"
            rx="3.2"
            ry="1.7"
            transform="rotate(-28 16.5 8.5)"
            fill="rgba(255,255,255,0.55)"
          />
        </svg>

        {showAvatarOnPawn && (
          <span
            className={`pointer-events-none absolute top-[18%] leading-none drop-shadow ${dims.avatarCls}`}
          >
            {avatar}
          </span>
        )}
      </motion.div>
    </div>
  );
}
