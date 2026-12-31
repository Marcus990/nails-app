import type { Mark, Point } from '@/domain/types';

import { dots } from './dots';
import { offset } from './nailSpace';

/** The knot sits slightly above the middle of the bow, because the tails hang below it. */
const KNOT_RISE = 0.14;
const KNOT_SIZE = 0.17;

/** A bow and its contrasting knot. They are separate because each has its own step and colour. */
export function knottedBow(center: Point, radius: number): { ribbon: Mark; knot: Mark } {
  return {
    ribbon: { kind: 'bow', center, radius },
    knot: dots([offset(center, 0, -radius * KNOT_RISE)], radius * KNOT_SIZE),
  };
}
