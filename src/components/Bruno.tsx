// Bruno, the guide bear, drawn from the character sheet. Every expression is
// face-first: brows, eyelids and mouth are always drawn the same way so the
// face is the thing to learn. This is a stand-in until the final artwork is
// added; swap the SVG here and every screen updates.

export type BrunoExpression = 'neutral' | 'happiness' | 'sadness' | 'anger' | 'fear' | 'surprise' | 'disgust';

const INK = '#3a2420';
const FUR = '#b0703f';
const CREAM = '#efe3c6';
const EAR = '#df5a3b';

type Eyes = 'dot' | 'smile' | 'droop' | 'lid' | 'wide' | 'squint';
type Mouth = 'flat' | 'smile' | 'frown' | 'teeth' | 'wobble' | 'o' | 'tongue';

/** [inner brow y, outer brow y, pinch toward the middle, which brow drops for disgust] */
const FACES: Record<BrunoExpression, { brows: [number, number, number]; eyes: Eyes; mouth: Mouth; earsDown?: boolean }> = {
  neutral: { brows: [46, 46, 0], eyes: 'dot', mouth: 'flat' },
  happiness: { brows: [42, 44, 0], eyes: 'smile', mouth: 'smile' },
  sadness: { brows: [39, 47, 0], eyes: 'droop', mouth: 'frown', earsDown: true },
  anger: { brows: [51, 42, 0], eyes: 'lid', mouth: 'teeth' },
  fear: { brows: [38, 43, 3], eyes: 'wide', mouth: 'wobble' },
  surprise: { brows: [36, 37, 0], eyes: 'wide', mouth: 'o' },
  disgust: { brows: [50, 46, 0], eyes: 'squint', mouth: 'tongue' },
};

function Eye({ cx, kind }: { cx: number; kind: Eyes }) {
  const cy = 58;
  switch (kind) {
    case 'smile':
      return <path d={`M${cx - 6} ${cy + 2} Q${cx} ${cy - 6} ${cx + 6} ${cy + 2}`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />;
    case 'wide':
      return (
        <>
          <circle cx={cx} cy={cy} r={8} fill="#fff" stroke={INK} strokeWidth={3} />
          <circle cx={cx} cy={cy + 1} r={3.6} fill={INK} />
        </>
      );
    case 'droop':
      return (
        <>
          <ellipse cx={cx} cy={cy + 1} rx={4.6} ry={5.5} fill={INK} />
          <path d={`M${cx - 7} ${cy - 1} Q${cx} ${cy - 3} ${cx + 7} ${cy + 1}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </>
      );
    case 'lid':
      return (
        <>
          <ellipse cx={cx} cy={cy + 2} rx={4.8} ry={4} fill={INK} />
          <path d={`M${cx - 7} ${cy - 1} L${cx + 7} ${cy - 1}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </>
      );
    case 'squint':
      return <path d={`M${cx - 6} ${cy} L${cx + 6} ${cy}`} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />;
    default:
      return (
        <>
          <ellipse cx={cx} cy={cy} rx={4.6} ry={6} fill={INK} />
          <circle cx={cx + 1.5} cy={cy - 2} r={1.5} fill="#fff" />
        </>
      );
  }
}

function MouthShape({ kind }: { kind: Mouth }) {
  switch (kind) {
    case 'smile':
      return (
        <>
          <path d="M49 83 Q60 99 71 83 Z" fill={INK} />
          <path d="M54 89 Q60 94 66 89" fill={EAR} />
        </>
      );
    case 'frown':
      return <path d="M51 92 Q60 83 69 92" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />;
    case 'teeth':
      return (
        <>
          <rect x={49} y={83} width={22} height={9} rx={3} fill="#fff" stroke={INK} strokeWidth={3} />
          <path d="M49 87.5 H71" stroke={INK} strokeWidth={2} />
        </>
      );
    case 'wobble':
      return <path d="M48 89 q3 -4 6 0 t6 0 t6 0 t6 0" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />;
    case 'o':
      return <ellipse cx={60} cy={88} rx={5.5} ry={7} fill={INK} />;
    case 'tongue':
      return (
        <>
          <path d="M51 86 Q60 82 69 87" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          <path d="M58 85 q4 9 8 1" fill={EAR} stroke={INK} strokeWidth={2.5} />
        </>
      );
    default:
      return <path d="M52 87 H68" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />;
  }
}

interface Props {
  expression?: BrunoExpression;
  size?: number | string;
  /** Optional coloured disc behind Bruno's head. */
  ring?: string;
  className?: string;
  /** Hide from screen readers when the meaning is given in nearby text. */
  decorative?: boolean;
}

export function Bruno({ expression = 'neutral', size = 120, ring, className, decorative }: Props) {
  const f = FACES[expression];
  const [inner, outer, pinch] = f.brows;
  const earY = f.earsDown ? 38 : 31;
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `Bruno the bear looking ${expression === 'neutral' ? 'calm' : expression}`}
    >
      {ring && <circle cx={60} cy={62} r={58} fill={ring} />}
      {[29, 91].map((x) => (
        <g key={x}>
          <circle cx={x} cy={earY} r={15} fill={FUR} stroke={INK} strokeWidth={4} />
          <circle cx={x} cy={earY} r={7} fill={EAR} />
        </g>
      ))}
      <circle cx={60} cy={64} r={42} fill={FUR} stroke={INK} strokeWidth={4} />
      <ellipse cx={60} cy={84} rx={21} ry={15} fill={CREAM} stroke={INK} strokeWidth={3.5} />
      <ellipse cx={60} cy={75} rx={6} ry={4.3} fill={INK} />
      {expression === 'disgust' && (
        <path d="M53 70 q3 -3 7 0 q4 -3 7 0" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      )}
      <path d={`M36 ${outer} L${52 - pinch} ${inner}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path
        d={`M${68 + pinch} ${expression === 'disgust' ? 44 : inner} L84 ${expression === 'disgust' ? 42 : outer}`}
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Eye cx={44} kind={f.eyes} />
      <Eye cx={76} kind={f.eyes} />
      <MouthShape kind={f.mouth} />
    </svg>
  );
}
