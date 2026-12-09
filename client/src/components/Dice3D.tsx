import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const TARGET_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: -90, y: 0 },
  3: { x: 0, y: -90 },
  4: { x: 0, y: 90 },
  5: { x: 90, y: 0 },
  6: { x: 0, y: 180 },
};

function DieFace({ value, transform }: { value: number; transform: string }) {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  return (
    <div className="dice-face" style={{ transform }}>
      {pips.map(([left, top], i) => (
        <span
          key={i}
          style={{ left: `${left}%`, top: `${top}%` }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
            value === 1 ? 'h-2.5 w-2.5 bg-[#FF806B]' : 'h-2 w-2 bg-[#202B46]'
          }`}
        />
      ))}
    </div>
  );
}

interface SingleDie3DProps {
  value: number;
  rolling: boolean;
  rollTrigger: number;
  seedOffset: number;
  size?: number;
}

function SingleDie3D({
  value,
  rolling,
  rollTrigger,
  seedOffset,
  size = 48,
}: SingleDie3DProps) {
  const prefersReduced = useReducedMotion();
  const half = size / 2;
  const target = TARGET_ROTATIONS[value] ?? TARGET_ROTATIONS[1];
  const [spinCount, setSpinCount] = useState(0);

  useEffect(() => {
    if (rollTrigger > 0) {
      setSpinCount((c) => c + 1);
    }
  }, [rollTrigger]);

  const extraX = prefersReduced ? 0 : spinCount * (360 * (2 + (seedOffset % 2)));
  const extraY = prefersReduced ? 0 : spinCount * (360 * (2 + ((seedOffset + 1) % 2)));

  const rotateX = rolling && !prefersReduced ? extraX + 190 + seedOffset * 45 : extraX + target.x;
  const rotateY = rolling && !prefersReduced ? extraY + 230 + seedOffset * 60 : extraY + target.y;

  return (
    <div className="dice-scene flex flex-col items-center">
      <motion.div
        animate={
          rolling && !prefersReduced
            ? { y: [0, -14, -4, -10, 0], scale: [1, 1.12, 1.04, 1.08, 1] }
            : { y: 0, scale: 1 }
        }
        transition={{ duration: prefersReduced ? 0 : 0.72, ease: 'easeOut' }}
      >
        <div
          className="dice-cube transition-transform duration-700 ease-out"
          style={{
            width: size,
            height: size,
            transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          }}
        >
          <DieFace value={1} transform={`rotateY(0deg) translateZ(${half}px)`} />
          <DieFace value={6} transform={`rotateY(180deg) translateZ(${half}px)`} />
          <DieFace value={3} transform={`rotateY(90deg) translateZ(${half}px)`} />
          <DieFace value={4} transform={`rotateY(-90deg) translateZ(${half}px)`} />
          <DieFace value={2} transform={`rotateX(90deg) translateZ(${half}px)`} />
          <DieFace value={5} transform={`rotateX(-90deg) translateZ(${half}px)`} />
        </div>
      </motion.div>
      {/* Realistic tabletop shadow */}
      <motion.div
        animate={rolling && !prefersReduced ? { scale: 0.72, opacity: 0.2 } : { scale: 1, opacity: 0.32 }}
        transition={{ duration: 0.5 }}
        className="mt-2 h-2 rounded-full bg-[#202B46] blur-[3px]"
        style={{ width: size * 0.85 }}
      />
    </div>
  );
}

interface DicePair3DProps {
  die1: number;
  die2: number;
  isRolling: boolean;
  rollTrigger: number;
  size?: number;
}

export function DicePair3D({
  die1,
  die2,
  isRolling,
  rollTrigger,
  size = 48,
}: DicePair3DProps) {
  return (
    <div className="inline-flex items-center gap-4">
      <SingleDie3D
        value={die1}
        rolling={isRolling}
        rollTrigger={rollTrigger}
        seedOffset={1}
        size={size}
      />
      <SingleDie3D
        value={die2}
        rolling={isRolling}
        rollTrigger={rollTrigger}
        seedOffset={2}
        size={size}
      />
    </div>
  );
}
