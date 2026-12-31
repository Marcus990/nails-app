import type { Point } from '@/domain/types';

import { dots } from './dots';
import { MEDIUM_NAIL_ASPECT, offset, polar } from './nailSpace';
import { curve, line } from './strokes';

type Web = {
  /** Where the spokes meet. */
  anchor: Point;
  /** Spoke directions in order; threads join each spoke to the next. */
  angles: number[];
  /** Longest spoke in nail widths. Spokes stop sooner at the edge of the nail. */
  reach: number;
  /** Position of each thread along the spokes, from 0 at the anchor to 1 at the end. */
  rings: number[];
  width: number;
  /** Whether the last spoke also joins the first. */
  closed?: boolean;
};

/** How far threads sag towards the anchor, as a share of their distance from it. */
const THREAD_SAG = 0.22;

function roomAlong(position: number, direction: number, size: number): number {
  if (Math.abs(direction) < 1e-9) return Infinity;
  return (direction > 0 ? size - position : -position) / direction;
}

function distanceToEdge(from: Point, degrees: number): number {
  const radians = (degrees * Math.PI) / 180;
  return Math.min(
    roomAlong(from.x, Math.sin(radians), 1),
    roomAlong(from.y * MEDIUM_NAIL_ASPECT, -Math.cos(radians), MEDIUM_NAIL_ASPECT),
  );
}

export function spiderWeb({ anchor, angles, reach, rings, width, closed = false }: Web) {
  const spokes = angles.map((angle) => ({
    angle,
    length: Math.min(reach, distanceToEdge(anchor, angle)),
  }));
  const pairs = spokes.flatMap((spoke, index) => {
    const next = spokes[index + 1] ?? (closed ? spokes[0] : undefined);
    return next ? [[spoke, next] as const] : [];
  });
  const threads = rings.flatMap((ring) =>
    pairs.map(([a, b]) => {
      const from = polar(anchor, a.angle, a.length * ring);
      const to = polar(anchor, b.angle, b.length * ring);
      const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
      const control = {
        x: middle.x + (anchor.x - middle.x) * THREAD_SAG * 2,
        y: middle.y + (anchor.y - middle.y) * THREAD_SAG * 2,
      };
      return curve(from, control, to, width);
    }),
  );
  return {
    spokes: spokes.map(({ angle, length }) => line(anchor, polar(anchor, angle, length), width)),
    threads,
  };
}

const SPIDER_LEG_ANGLES = [40, 72, 108, 140];

/** A spider hanging on a thread from `hook`. `size` is its body length in nail widths. */
export function hangingSpider(hook: Point, center: Point, size: number) {
  const legWidth = size * 0.08;
  const legs = [-1, 1].flatMap((side) =>
    SPIDER_LEG_ANGLES.map((angle) =>
      curve(
        center,
        polar(center, side * angle, size * 0.75),
        polar(offset(center, 0, size * 0.12), side * angle, size * 0.85),
        legWidth,
      ),
    ),
  );
  return {
    thread: line(hook, center, legWidth),
    body: [dots([center], size * 0.3), dots([offset(center, 0, -size * 0.36)], size * 0.18)],
    legs,
  };
}
