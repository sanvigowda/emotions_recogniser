import type { StickerDef, TierLevel } from '../config/stickers';
import { Bruno } from './Bruno';
import { Icon } from './Icon';

interface Props {
  sticker: StickerDef;
  /** Outline level: 1 Paper, 2 Copper, 3 Teal, 4 Gold, 5 Shining. */
  tier?: TierLevel;
  size?: number;
}

/** A die-cut sticker: cream disc whose outline grows with the learner's effort. */
export function StickerFace({ sticker, tier = 1, size = 84 }: Props) {
  return (
    <span className={`sticker-face tier-${tier}`} aria-hidden>
      {sticker.bruno ? (
        <Bruno expression={sticker.bruno} size={size} decorative />
      ) : (
        sticker.icon && <Icon name={sticker.icon} size={Math.round(size * 0.75)} />
      )}
    </span>
  );
}
