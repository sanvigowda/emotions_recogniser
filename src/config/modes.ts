import type { IconName } from '../components/Icon';
import type { ExpressionId } from '../face/expressions';

export type ModeId = 'explore' | 'steady' | 'gentle' | 'rebuild';

export interface ModeDef {
  id: ModeId;
  name: string;
  icon: IconName;
  /** Who this mode was designed around. Users choose freely; nothing is assigned. */
  forWhom: string;
  description: string;
  /** Score (0..1) the expression must reach to count as a success. */
  threshold: number;
  /** How long the score must stay above threshold. */
  holdMs: number;
  /** Passed to the scorer: below 1 means a smaller movement counts as full. */
  sensitivity: number;
  /** Score paired movements by the stronger side of the face. */
  oneSided: boolean;
  /** Suggest a rest after this many minutes of practice. */
  restAfterMin: number;
  /** Goals pre-ticked on the goals screen. Users can change them. */
  suggestedGoals: ExpressionId[];
  /** Show step-by-step written cues before each attempt. */
  explicitSteps: boolean;
}

export const MODES: ModeDef[] = [
  {
    id: 'explore',
    name: 'Explore',
    icon: 'compass',
    forWhom: 'Anyone curious to practise',
    description: 'A balanced pace with all expressions available.',
    threshold: 0.55,
    holdMs: 1500,
    sensitivity: 1,
    oneSided: false,
    restAfterMin: 15,
    suggestedGoals: ['happiness', 'surprise', 'sadness', 'anger', 'fear'],
    explicitSteps: false,
  },
  {
    id: 'steady',
    name: 'Steady',
    icon: 'steps',
    forWhom: 'Designed with autistic learners in mind',
    description: 'Predictable steps, clear written cues for each movement, no time pressure.',
    threshold: 0.5,
    holdMs: 1500,
    sensitivity: 1,
    oneSided: false,
    restAfterMin: 12,
    suggestedGoals: ['sadness', 'anger', 'fear'],
    explicitSteps: true,
  },
  {
    id: 'gentle',
    name: 'Gentle',
    icon: 'sprout',
    forWhom: "Designed with Parkinson's and facial palsy in mind",
    description: 'Smaller movements count, either side of the face can lead, and short sessions.',
    threshold: 0.4,
    holdMs: 1000,
    sensitivity: 0.6,
    oneSided: true,
    restAfterMin: 8,
    suggestedGoals: ['happiness', 'surprise'],
    explicitSteps: true,
  },
  {
    id: 'rebuild',
    name: 'Rebuild',
    icon: 'bricks',
    forWhom: 'Designed with brain-injury recovery in mind',
    description: 'Short, repeatable sessions that build up one expression at a time.',
    threshold: 0.45,
    holdMs: 1200,
    sensitivity: 0.8,
    oneSided: false,
    restAfterMin: 10,
    suggestedGoals: ['happiness', 'sadness'],
    explicitSteps: true,
  },
];

export const MODE_BY_ID = Object.fromEntries(MODES.map((m) => [m.id, m])) as Record<ModeId, ModeDef>;
