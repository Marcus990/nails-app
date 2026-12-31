import type { Mark, Point } from '@/domain/types';

import { anglesAround, polar } from './nailSpace';

/**
 * An uneven patch of colour. `wobble` scales the radius at evenly spaced angles, starting at the
 * tip and turning clockwise, so each patch has its own shape.
 */
export function patch(center: Point, radius: number, wobble: number[]): Mark {
  const angles = anglesAround(wobble.length);
  return {
    kind: 'blob',
    points: wobble.map((scale, index) => polar(center, angles[index] ?? 0, radius * scale)),
  };
}
