import type { Mark, Point } from '@/domain/types';

import { dots } from './dots';
import { leaf, leafFan } from './flowers';
import { offset, polar } from './nailSpace';
import { curve } from './strokes';

/** Two cherries on a shared stem. `size` is the width of the pair in nail widths. */
export function cherryPair(center: Point, size: number) {
  const fruitRadius = size * 0.24;
  const left = offset(center, -size * 0.26, size * 0.3);
  const right = offset(center, size * 0.26, size * 0.4);
  const joint = offset(center, size * 0.06, -size * 0.55);
  const stemWidth = size * 0.055;
  const stemTo = (fruit: Point, bend: number): Mark =>
    curve(
      joint,
      offset(center, bend, -size * 0.2),
      offset(fruit, 0, -fruitRadius * 0.75),
      stemWidth,
    );
  const shine = (fruit: Point) => offset(fruit, -fruitRadius * 0.35, -fruitRadius * 0.35);

  return {
    fruit: dots([left, right], fruitRadius),
    stems: [stemTo(left, -size * 0.2), stemTo(right, size * 0.28)],
    leaf: leaf(joint, 65, size * 0.42),
    shine: dots([shine(left), shine(right)], fruitRadius * 0.2),
  };
}

/** Outline of a strawberry pointing at the tip, as offsets from its centre in strawberry widths. */
const STRAWBERRY_OUTLINE: [number, number][] = [
  [0, -0.62],
  [0.16, -0.54],
  [0.32, -0.32],
  [0.45, -0.04],
  [0.49, 0.2],
  [0.4, 0.4],
  [0.2, 0.48],
  [0, 0.46],
  [-0.2, 0.48],
  [-0.4, 0.4],
  [-0.49, 0.2],
  [-0.45, -0.04],
  [-0.32, -0.32],
  [-0.16, -0.54],
];

const STRAWBERRY_SEEDS: [number, number][] = [
  [0, -0.36],
  [-0.17, -0.12],
  [0.17, -0.12],
  [-0.28, 0.14],
  [0, 0.12],
  [0.28, 0.14],
];

/** A small strawberry pointing at the tip. `size` is its width in nail widths. */
export function strawberry(center: Point, size: number) {
  const place = ([right, down]: [number, number]) => offset(center, right * size, down * size);
  return {
    body: { kind: 'blob', points: STRAWBERRY_OUTLINE.map(place) } satisfies Mark,
    cap: leafFan(offset(center, 0, size * 0.62), size * 0.42, 5, 150),
    seeds: dots(STRAWBERRY_SEEDS.map(place), size * 0.045),
  };
}

export type Berry = { center: Point; radius: number };

/** Blueberries with a star-shaped crown and a soft highlight. */
export function blueberries(berries: Berry[]) {
  return {
    fruit: berries.map(({ center, radius }) => dots([center], radius)),
    crowns: berries.map(({ center, radius }): Mark => ({
      kind: 'star',
      center,
      radius: radius * 0.48,
      points: 5,
    })),
    shine: berries.map(({ center, radius }) =>
      curve(
        polar(center, -80, radius * 0.72),
        polar(center, -45, radius * 0.92),
        polar(center, -10, radius * 0.72),
        radius * 0.14,
      ),
    ),
  };
}
