// Face movements the scorer may use, with the words shown to learners.
//
// Each key is a MediaPipe blendshape name. `paired` movements have separate
// Left/Right scores that are combined. Only movements listed here can be
// picked by the tuning script, so gaze and jaw-shift movements are left out
// on purpose: they say where someone is looking, not what they feel.

export interface Movement {
  paired: boolean;
  /** Short name next to the movement's live bar. */
  label: string;
  /** How to make the movement, shown when it is the weakest part. */
  cue: string;
  /** How to undo the movement, shown when it is working against an expression. */
  relax: string;
}

export const MOVEMENTS: Record<string, Movement> = {
  browInnerUp: { paired: false, label: 'Inner brows up', cue: 'Lift the inner ends of your eyebrows, toward the middle', relax: 'Let the inner ends of your eyebrows settle' },
  browOuterUp: { paired: true, label: 'Outer brows up', cue: 'Lift the outer ends of your eyebrows', relax: 'Let the outer ends of your eyebrows drop' },
  browDown: { paired: true, label: 'Brows down', cue: 'Pull your eyebrows down and together', relax: 'Unfurrow your brow' },
  eyeWide: { paired: true, label: 'Eyes wide', cue: 'Open your eyes wide', relax: 'Let your eyes relax to their normal size' },
  eyeSquint: { paired: true, label: 'Eyes narrowed', cue: 'Narrow your eyes slightly', relax: 'Soften around your eyes' },
  eyeBlink: { paired: true, label: 'Eyelids lowered', cue: 'Let your upper eyelids droop a little', relax: 'Open your eyelids a little more' },
  cheekSquint: { paired: true, label: 'Cheeks up', cue: 'Let your cheeks rise toward your eyes', relax: 'Let your cheeks drop' },
  noseSneer: { paired: true, label: 'Nose wrinkled', cue: 'Wrinkle your nose', relax: 'Relax your nose' },
  mouthSmile: { paired: true, label: 'Smile', cue: 'Pull the corners of your mouth up and out', relax: 'Let the smile go' },
  mouthFrown: { paired: true, label: 'Mouth corners down', cue: 'Pull the corners of your mouth down', relax: 'Lift the corners of your mouth back to resting' },
  mouthStretch: { paired: true, label: 'Lips stretched', cue: 'Stretch your lips back toward your ears', relax: 'Let your lips relax back' },
  mouthPress: { paired: true, label: 'Lips pressed', cue: 'Press your lips together firmly', relax: 'Unpress your lips' },
  mouthDimple: { paired: true, label: 'Mouth corners back', cue: 'Press the corners of your mouth back', relax: 'Let the corners of your mouth relax' },
  mouthUpperUp: { paired: true, label: 'Upper lip up', cue: 'Raise your upper lip', relax: 'Let your upper lip drop' },
  mouthLowerDown: { paired: true, label: 'Lower lip down', cue: 'Pull your lower lip down', relax: 'Let your lower lip rise' },
  mouthShrugLower: { paired: false, label: 'Lower lip up', cue: 'Push your lower lip up a little', relax: 'Let your lower lip relax' },
  mouthPucker: { paired: false, label: 'Lips puckered', cue: 'Push your lips forward', relax: 'Relax your lips back' },
  mouthFunnel: { paired: false, label: 'Lips rounded', cue: 'Round your lips into an O', relax: 'Let your lips lose the O shape' },
  jawOpen: { paired: false, label: 'Jaw open', cue: 'Let your jaw drop open', relax: 'Close your mouth a little' },
};
