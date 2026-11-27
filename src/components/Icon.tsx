// Face Play icon set, drawn to match Bruno: thick outline-brown strokes, flat
// fills from the character sheet palette, rounded ends. All icons share a
// 48×48 grid so they line up at any size.
import type { ReactNode } from 'react';

const INK = '#3a2420';
const FUR = '#b0703f';
const CREAM = '#efe3c6';
const RED = '#df5a3b';
const MUSTARD = '#efb93a';
const TEAL = '#4f9a97';

const line = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Gear outline with `teeth` teeth, as a closed path. */
function gearPath(cx: number, cy: number, outer: number, inner: number, teeth: number) {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const corners = [
      [inner, a - step * 0.5],
      [inner, a - step * 0.28],
      [outer, a - step * 0.18],
      [outer, a + step * 0.18],
      [inner, a + step * 0.28],
    ];
    for (const [r, t] of corners) pts.push(`${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

/** A bear paw print: one pad and three toes. */
function Paw({ x, y, rotate }: { x: number; y: number; rotate: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <ellipse cx={0} cy={3} rx={6.5} ry={5.5} fill={FUR} {...line} strokeWidth={2.5} />
      {[-6, 0, 6].map((tx) => (
        <circle key={tx} cx={tx} cy={tx === 0 ? -6.5 : -4.5} r={2.6} fill={FUR} {...line} strokeWidth={2.5} />
      ))}
    </g>
  );
}

const ICONS = {
  lock: (
    <>
      <path d="M16 22 V16 a8 8 0 0 1 16 0 V22" fill="none" {...line} />
      <rect x={10} y={21} width={28} height={20} rx={5} fill={MUSTARD} {...line} />
      <circle cx={24} cy={29.5} r={2.6} fill={INK} />
      <path d="M24 31 V35" {...line} />
    </>
  ),
  compass: (
    <>
      <circle cx={24} cy={24} r={17} fill={CREAM} {...line} />
      <path d="M24 10 L28.5 24 H19.5 Z" fill={RED} {...line} strokeWidth={2.5} />
      <path d="M19.5 24 H28.5 L24 38 Z" fill={TEAL} {...line} strokeWidth={2.5} />
      <circle cx={24} cy={24} r={2.2} fill={INK} />
    </>
  ),
  steps: (
    <>
      <path d="M7 41 V32 H16 V23 H25 V14 H34 V7 H41 V41 Z" fill={TEAL} {...line} />
      <path d="M16 32 H41 M25 23 H41 M34 14 H41" fill="none" {...line} strokeWidth={2} />
    </>
  ),
  sprout: (
    <>
      <path d="M11 43 Q24 34 37 43 Z" fill={FUR} {...line} />
      <path d="M24 40 V23" {...line} />
      <path d="M24 30 C15 30 10 23 11 16 C19 16 24 21 24 30 Z" fill={TEAL} {...line} />
      <path d="M24 25 C25 16 32 10 39 11 C39 19 33 25 24 25 Z" fill={TEAL} {...line} />
    </>
  ),
  bricks: (
    <>
      <rect x={15} y={11} width={18} height={11} rx={2.5} fill={MUSTARD} {...line} />
      <rect x={6} y={22} width={18} height={11} rx={2.5} fill={RED} {...line} />
      <rect x={24} y={22} width={18} height={11} rx={2.5} fill={FUR} {...line} />
      <path d="M6 37 H42" {...line} />
    </>
  ),
  paws: (
    <>
      <Paw x={16} y={31} rotate={-12} />
      <Paw x={32} y={16} rotate={14} />
    </>
  ),
  medal: (
    <>
      <path d="M15 6 H22 L27 20 H20 Z" fill={RED} {...line} strokeWidth={2.5} />
      <path d="M33 6 H26 L21 20 H28 Z" fill={TEAL} {...line} strokeWidth={2.5} />
      <circle cx={24} cy={30} r={11.5} fill={MUSTARD} {...line} />
      <path
        d="M24 23.5 L25.9 27.6 L30.3 28 L27 31 L28 35.4 L24 33.1 L20 35.4 L21 31 L17.7 28 L22.1 27.6 Z"
        fill={CREAM}
        {...line}
        strokeWidth={2}
      />
    </>
  ),
  sunflower: (
    <>
      <path d="M24 30 V44" {...line} />
      <path d="M24 39 C30 39 34 35 35 31 C30 31 25 34 24 39 Z" fill={TEAL} {...line} strokeWidth={2.5} />
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse
          key={i}
          cx={24}
          cy={11.5}
          rx={3.8}
          ry={6.2}
          fill={MUSTARD}
          {...line}
          strokeWidth={2.5}
          transform={`rotate(${i * 45} 24 20)`}
        />
      ))}
      <circle cx={24} cy={20} r={6} fill={FUR} {...line} strokeWidth={2.5} />
    </>
  ),
  ten: (
    <>
      <path d={gearPath(24, 24, 19, 15.5, 12)} fill={TEAL} {...line} strokeWidth={2.5} />
      <text
        x={24}
        y={30.5}
        textAnchor="middle"
        fontFamily="'Bowlby One', 'Arial Black', sans-serif"
        fontSize={16}
        fill={CREAM}
        stroke={INK}
        strokeWidth={1.2}
        paintOrder="stroke"
      >
        10
      </text>
    </>
  ),
  calendar: (
    <>
      <rect x={8} y={11} width={32} height={30} rx={5} fill={CREAM} {...line} />
      <path d="M8 21 V16 a5 5 0 0 1 5 -5 H35 a5 5 0 0 1 5 5 V21 Z" fill={RED} {...line} />
      <path d="M17 7 V14 M31 7 V14" {...line} />
      <circle cx={16} cy={30} r={2.8} fill={TEAL} />
      <circle cx={24} cy={30} r={2.8} fill={TEAL} />
      <circle cx={32} cy={30} r={2.8} fill={TEAL} />
    </>
  ),
  check: <path d="M11 25 L20 34 L37 14" fill="none" {...line} strokeWidth={5} />,
  mirror: (
    <>
      <path d="M24 34 V41 M16 42 H32" {...line} />
      <ellipse cx={24} cy={19} rx={12} ry={15} fill={FUR} {...line} />
      <ellipse cx={24} cy={19} rx={7.5} ry={10.5} fill={TEAL} {...line} strokeWidth={2.5} />
      <path d="M20 15 Q21 12 24 11" fill="none" stroke={CREAM} strokeWidth={2.5} strokeLinecap="round" />
    </>
  ),
  book: (
    <>
      <path d="M24 13 C19 9 11 9 6 11 V39 C11 37 19 37 24 41 Z" fill={CREAM} {...line} />
      <path d="M24 13 C29 9 37 9 42 11 V39 C37 37 29 37 24 41 Z" fill={CREAM} {...line} />
      <circle cx={15} cy={24} r={5} fill={RED} {...line} strokeWidth={2.5} />
      <circle cx={33} cy={23} r={5} fill={MUSTARD} {...line} strokeWidth={2.5} />
    </>
  ),
  gear: (
    <>
      <path d={gearPath(24, 24, 19, 14.5, 8)} fill={MUSTARD} {...line} />
      <circle cx={24} cy={24} r={5.5} fill={CREAM} {...line} />
    </>
  ),
  people: (
    <>
      <path d="M26 41 a10 10 0 0 1 18 0 Z" fill={TEAL} {...line} />
      <circle cx={35} cy={22} r={6} fill={TEAL} {...line} />
      <path d="M4 42 a12 12 0 0 1 24 0 Z" fill={FUR} {...line} />
      <circle cx={16} cy={20} r={7.5} fill={FUR} {...line} />
    </>
  ),
  sparkle: (
    <path
      d="M24 5 C25.5 17 31 22.5 43 24 C31 25.5 25.5 31 24 43 C22.5 31 17 25.5 5 24 C17 22.5 22.5 17 24 5 Z"
      fill={MUSTARD}
      {...line}
    />
  ),
  sun: (
    <>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        const p = (r: number) => `${(24 + r * Math.cos(a)).toFixed(2)} ${(24 + r * Math.sin(a)).toFixed(2)}`;
        return (
          <g key={i}>
            <path d={`M${p(14)} L${p(20)}`} stroke={INK} strokeWidth={8} strokeLinecap="round" />
            <path d={`M${p(14)} L${p(20)}`} stroke={MUSTARD} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        );
      })}
      <circle cx={24} cy={24} r={10} fill={MUSTARD} {...line} />
      <path d="M20 26 Q24 30 28 26" fill="none" {...line} strokeWidth={2.5} />
    </>
  ),
  rainbow: (
    <>
      {[
        [17, RED],
        [12, MUSTARD],
        [7, TEAL],
      ].map(([r, c]) => (
        <g key={r}>
          <path d={`M${24 - +r} 36 A${r} ${r} 0 0 1 ${24 + +r} 36`} fill="none" stroke={INK} strokeWidth={8} />
          <path d={`M${24 - +r} 36 A${r} ${r} 0 0 1 ${24 + +r} 36`} fill="none" stroke={c as string} strokeWidth={4} />
        </g>
      ))}
      <circle cx={8} cy={37} r={5.5} fill={CREAM} {...line} strokeWidth={2.5} />
      <circle cx={40} cy={37} r={5.5} fill={CREAM} {...line} strokeWidth={2.5} />
    </>
  ),
  flame: (
    <>
      <path d="M24 5 C30 13 38 19 38 30 A14 14 0 0 1 10 30 C10 22 15 18 17 11 C20 16 22 17 24 5 Z" fill={RED} {...line} />
      <path d="M24 22 C27 26 31 29 31 34 A7 7 0 0 1 17 34 C17 30 21 27 24 22 Z" fill={MUSTARD} {...line} strokeWidth={2.5} />
    </>
  ),
  mountain: (
    <>
      <path d="M4 41 L18 15 L26 28 L31 21 L44 41 Z" fill={TEAL} {...line} />
      <path d="M13.2 24 L18 15 L22.8 23.4 L20 22 L17.5 24.6 Z" fill={CREAM} {...line} strokeWidth={2} />
      <path d="M18 15 V6" {...line} />
      <path d="M18 6 L26 8.5 L18 11.5 Z" fill={RED} {...line} strokeWidth={2.5} />
    </>
  ),
  heart: (
    <>
      <path d="M24 41 C10 31 5 23 7 16 C9 9 18 8 24 15 C30 8 39 9 41 16 C43 23 38 31 24 41 Z" fill={RED} {...line} />
      <path d="M13 17 Q14 13 18 13" fill="none" stroke={CREAM} strokeWidth={2.5} strokeLinecap="round" />
    </>
  ),
  rocket: (
    <>
      <path d="M19 33 Q24 46 29 33 Z" fill={MUSTARD} {...line} strokeWidth={2.5} />
      <path d="M16 25 L9 34 L16 33 Z M32 25 L39 34 L32 33 Z" fill={RED} {...line} strokeWidth={2.5} />
      <path d="M24 4 C32 10 34 20 32 33 H16 C14 20 16 10 24 4 Z" fill={CREAM} {...line} />
      <circle cx={24} cy={17} r={4.2} fill={TEAL} {...line} strokeWidth={2.5} />
    </>
  ),
  trophy: (
    <>
      <path d="M14 12 H9 A5.5 5.5 0 0 0 15 22 M34 12 H39 A5.5 5.5 0 0 1 33 22" fill="none" {...line} />
      <path d="M13 8 H35 V17 A11 11 0 0 1 13 17 Z" fill={MUSTARD} {...line} />
      <path d="M21 28 H27 V34 H21 Z" fill={MUSTARD} {...line} strokeWidth={2.5} />
      <rect x={14} y={34} width={20} height={7} rx={2.5} fill={FUR} {...line} />
    </>
  ),
  star: <path d={starPath(24, 25, 20, 9, 5)} fill={MUSTARD} {...line} />,
  arrowRight: <path d="M9 24 H37 M27 13 L38 24 L27 35" fill="none" {...line} strokeWidth={5} />,
  arrowLeft: <path d="M39 24 H11 M21 13 L10 24 L21 35" fill="none" {...line} strokeWidth={5} />,
  moon: (
    <>
      <path d="M29 6 A18 18 0 1 0 42 33 A14 14 0 0 1 29 6 Z" fill={CREAM} {...line} />
      <circle cx={36} cy={11} r={2.5} fill={MUSTARD} />
      <circle cx={42} cy={20} r={1.8} fill={MUSTARD} />
    </>
  ),
} satisfies Record<string, ReactNode>;

/** A star with `n` points, as a closed path. */
function starPath(cx: number, cy: number, outer: number, inner: number, n: number) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

export type IconName = keyof typeof ICONS;

interface Props {
  name: IconName;
  size?: number;
  className?: string;
  /** Accessible name. Omit when nearby text already says the same thing. */
  label?: string;
}

export function Icon({ name, size = 24, className, label }: Props) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={className ? `icon ${className}` : 'icon'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}
