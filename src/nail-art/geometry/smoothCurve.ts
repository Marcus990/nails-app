import type { Point } from '@/domain/types';

import { closeContour, type Contour, type OpenPath, type Segment } from './contour';

/** 0.5 gives a centripetal Catmull-Rom curve, which never loops or overshoots between points. */
const CENTRIPETAL = 0.5;

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function withoutRepeats(points: readonly Point[]): Point[] {
  return points.filter((point, index) => {
    const previous = points[index - 1];
    return !previous || distance(previous, point) > 0;
  });
}

/**
 * Control point next to `from` for the curve from `from` to `to`, given the neighbour on the other
 * side of `from`. This is the usual conversion of a Catmull-Rom curve to a cubic Bézier.
 */
function controlPoint(before: Point, from: Point, to: Point): Point {
  const near = distance(before, from) ** CENTRIPETAL;
  const far = distance(from, to) ** CENTRIPETAL;
  if (near === 0) return from;
  const weight = (axis: 'x' | 'y') =>
    (near ** 2 * to[axis] -
      far ** 2 * before[axis] +
      (2 * near ** 2 + 3 * near * far + far ** 2) * from[axis]) /
    (3 * near * (near + far));
  return { x: weight('x'), y: weight('y') };
}

function curveBetween(before: Point, from: Point, to: Point, after: Point): Segment {
  return { to, via: [controlPoint(before, from, to), controlPoint(after, to, from)] };
}

/** A smooth line through every point. Undefined when fewer than two distinct points are given. */
export function smoothPath(points: readonly Point[]): OpenPath | undefined {
  const distinct = withoutRepeats(points);
  const [start, ...targets] = distinct;
  if (!start || targets.length === 0) return undefined;
  const segments = targets.map((to, index) => {
    const from = distinct[index] ?? start;
    return curveBetween(distinct[index - 1] ?? from, from, to, distinct[index + 2] ?? to);
  });
  return { start, segments };
}

/** Straight lines from point to point. Undefined when fewer than two distinct points are given. */
export function straightPath(points: readonly Point[]): OpenPath | undefined {
  const [start, ...targets] = withoutRepeats(points);
  if (!start || targets.length === 0) return undefined;
  return { start, segments: targets.map((to) => ({ to })) };
}

/** A smooth closed shape through every point. Undefined with fewer than three distinct points. */
export function smoothContour(points: readonly Point[]): Contour | undefined {
  const [first] = points;
  if (!first) return undefined;
  const distinct = withoutRepeats([...points, first]).slice(0, -1);
  const [start] = distinct;
  if (!start || distinct.length < 3) return undefined;
  const at = (index: number) => distinct[(index + distinct.length) % distinct.length] ?? start;
  return closeContour({
    start,
    segments: distinct.map((from, index) =>
      curveBetween(at(index - 1), from, at(index + 1), at(index + 2)),
    ),
  });
}
