import type { Mark, Point } from '@/domain/types';

import { dots } from './dots';
import { polar } from './nailSpace';

/** Flower centres are painted a little under a third of the bloom's size. */
const FLOWER_CENTER_RATIO = 0.3;

export type Bloom = { center: Point; radius: number };

export function leaf(base: Point, degrees: number, length: number): Mark {
  return { kind: 'leaf', base, length, angle: degrees };
}

/** A fan of leaves from one point, centred on the direction of the tip. */
export function leafFan(base: Point, length: number, count: number, spread: number): Mark[] {
  const gap = count > 1 ? spread / (count - 1) : 0;
  const first = count > 1 ? -spread / 2 : 0;
  return Array.from({ length: count }, (_, index) => leaf(base, first + index * gap, length));
}

/** Petals and centres are separate because they are painted in different steps and colours. */
export function flowerField(blooms: Bloom[], petals: number): { petals: Mark[]; centers: Mark[] } {
  return {
    petals: blooms.map(({ center, radius }) => ({ kind: 'flower', center, radius, petals })),
    centers: blooms.map(({ center, radius }) => dots([center], radius * FLOWER_CENTER_RATIO)),
  };
}

/** A leaf that peeks out from behind a bloom. */
export function leafBehind({ center, radius }: Bloom, degrees: number): Mark {
  return leaf(polar(center, degrees, radius * 0.7), degrees, radius * 0.95);
}
