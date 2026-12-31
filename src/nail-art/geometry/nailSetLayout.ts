import { FINGERS, type Finger, type NailLength } from '@/domain/types';

import { nailAspect, type Size } from './coordinates';

/** Nail widths relative to the thumb, close to common press-on tip sizes. */
const RELATIVE_WIDTHS: Record<Finger, number> = {
  thumb: 1,
  index: 0.8,
  middle: 0.86,
  ring: 0.8,
  pinky: 0.64,
};
/** All distances below are relative to the thumb's width. */
const GAP = 0.14;
/** How much lower the ends of the row sit than its middle, like the fingertips of a flat hand. */
const ARC_DEPTH = 0.22;
/** A set with one or two nails is centred in the row instead of growing to fill it. */
const MIN_ROW_WIDTH = 2.5;

export type NailPosition = Size & { finger: Finger; x: number; y: number };
export type NailSetLayout = Size & {
  positions: NailPosition[];
  /** Space between neighbouring nails. */
  gap: number;
};

/** Places nails side by side in finger order within `width`, lined up along the cuticle. */
export function nailSetLayout(
  fingers: readonly Finger[],
  length: NailLength,
  width: number,
): NailSetLayout {
  const ordered = FINGERS.filter((finger) => fingers.includes(finger));
  if (ordered.length === 0) return { width, height: 0, positions: [], gap: 0 };

  const rowWidth =
    ordered.reduce((sum, finger) => sum + RELATIVE_WIDTHS[finger], 0) + GAP * (ordered.length - 1);
  const unit = width / Math.max(MIN_ROW_WIDTH, rowWidth);
  const rowStart = (width - rowWidth * unit) / 2;

  let x = rowStart;
  const placed = ordered.map((finger) => {
    const nailWidth = RELATIVE_WIDTHS[finger] * unit;
    const height = nailWidth * nailAspect(length);
    // From -1 at the left end of the full width to 1 at the right end.
    const fromMiddle = ((x + nailWidth / 2) / width) * 2 - 1;
    const cuticle = ARC_DEPTH * unit * fromMiddle ** 2;
    const position = { finger, x, y: cuticle - height, width: nailWidth, height };
    x += nailWidth + GAP * unit;
    return position;
  });

  const top = Math.min(...placed.map(({ y }) => y));
  const positions = placed.map((position) => ({ ...position, y: position.y - top }));
  const height = Math.max(...positions.map((position) => position.y + position.height));
  return { width, height, positions, gap: GAP * unit };
}
