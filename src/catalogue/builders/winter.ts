import type { Mark, Point } from '@/domain/types';

import { anglesAround, offset, polar } from './nailSpace';
import { curvePoints, line } from './strokes';

const BRANCH_ANGLE = 50;

/** A six-armed snowflake: three crossing lines, then a pair of short branches on each arm. */
export function snowflake(center: Point, radius: number, width: number): Mark[] {
  const arms = anglesAround(6);
  const spines = arms
    .slice(0, 3)
    .map((angle) => line(polar(center, angle, radius), polar(center, angle + 180, radius), width));
  const branches = arms.flatMap((angle) => {
    const fork = polar(center, angle, radius * 0.55);
    return [-BRANCH_ANGLE, BRANCH_ANGLE].map((turn) =>
      line(fork, polar(fork, angle + turn, radius * 0.36), width),
    );
  });
  return [...spines, ...branches];
}

/** A fir tree of single brush strokes: a trunk, then sloping branches that widen downwards. */
export function firTree(base: Point, height: number, tiers: number, width: number): Mark[] {
  const top = offset(base, 0, -height);
  const branches = Array.from({ length: tiers }, (_, tier) => {
    const progress = (tier + 1) / tiers;
    const start = offset(top, 0, height * 0.82 * (tier / tiers));
    const reach = height * 0.32 * progress;
    return [-1, 1].map((side) => line(start, offset(start, side * reach, reach * 0.75), width));
  }).flat();
  return [line(top, base, width), ...branches];
}

/** Snow lying across the cuticle end, rising to `peak` between the two side heights. */
export function snowdrift(left: number, peak: number, right: number): Mark {
  const surface = curvePoints({ x: 0, y: left }, { x: 0.45, y: peak }, { x: 1, y: right });
  return { kind: 'contour', loops: [[...surface, { x: 1, y: 1 }, { x: 0, y: 1 }]] };
}
