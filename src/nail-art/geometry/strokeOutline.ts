import type { Point } from '@/domain/types';

import { circle, polygon, type Contour, type OpenPath } from './contour';
import { distance, smoothPath, straightPath, withoutRepeats } from './smoothCurve';

/** Spacing of the outline points, relative to the stroke width. */
const SPACING = 0.25;
const MIN_SAMPLES = 6;
const MAX_SAMPLES = 32;
const CAP_SAMPLES = 10;
/** Largest change of direction, in radians, between two neighbouring outline points. */
const MAX_TURN = Math.PI / 24;
/** Slack for rounding when checking whether an edge point lies inside the stroke itself. */
const INSIDE_TOLERANCE = 0.98;

type Sample = { point: Point; normal: Point };

function cubicAt([a, b, c, d]: readonly [Point, Point, Point, Point], t: number): Point {
  const s = 1 - t;
  const mix = (axis: 'x' | 'y') =>
    s ** 3 * a[axis] + 3 * s ** 2 * t * b[axis] + 3 * s * t ** 2 * c[axis] + t ** 3 * d[axis];
  return { x: mix('x'), y: mix('y') };
}

function flatten({ start, segments }: OpenPath, spacing: number): Point[] {
  const points = [start];
  let from = start;
  for (const { to, via } of segments) {
    const wanted = Math.ceil(distance(from, to) / spacing);
    const count = Math.min(MAX_SAMPLES, Math.max(MIN_SAMPLES, wanted));
    const controls = [from, via?.[0] ?? from, via?.[1] ?? to, to] as const;
    for (let step = 1; step <= count; step += 1) points.push(cubicAt(controls, step / count));
    from = to;
  }
  return withoutRepeats(points);
}

function withNormals(points: Point[]): Sample[] {
  return points.map((point, index) => {
    const before = points[index - 1] ?? point;
    const after = points[index + 1] ?? point;
    const length = distance(before, after) || 1;
    return {
      point,
      normal: { x: (after.y - before.y) / length, y: (before.x - after.x) / length },
    };
  });
}

function blend(from: Sample, to: Sample, amount: number): Sample {
  const mix = (a: Point, b: Point): Point => ({
    x: a.x + (b.x - a.x) * amount,
    y: a.y + (b.y - a.y) * amount,
  });
  const normal = mix(from.normal, to.normal);
  const length = Math.hypot(normal.x, normal.y) || 1;
  return {
    point: mix(from.point, to.point),
    normal: { x: normal.x / length, y: normal.y / length },
  };
}

/** Adds samples where the line turns quickly, so the outer side of a bend stays round. */
function roundTurns(samples: Sample[]): Sample[] {
  return samples.flatMap((sample, index) => {
    const previous = samples[index - 1];
    if (!previous) return [sample];
    const cosine = previous.normal.x * sample.normal.x + previous.normal.y * sample.normal.y;
    const turn = Math.acos(Math.min(1, Math.max(-1, cosine)));
    const count = Math.max(1, Math.ceil(turn / MAX_TURN));
    return Array.from({ length: count }, (_, step) => blend(previous, sample, (step + 1) / count));
  });
}

function offset({ point, normal }: Sample, amount: number): Point {
  return { x: point.x + normal.x * amount, y: point.y + normal.y * amount };
}

/** Half circle around the end of a line, from its left edge to its right edge. */
function cap({ point, normal }: Sample, radius: number): Point[] {
  return Array.from({ length: CAP_SAMPLES - 1 }, (_, index) => {
    const angle = (Math.PI * (index + 1)) / CAP_SAMPLES;
    const along = Math.sin(angle) * radius;
    const across = Math.cos(angle) * radius;
    return {
      x: point.x + normal.x * across - normal.y * along,
      y: point.y + normal.y * across + normal.x * along,
    };
  });
}

/**
 * Outline of a brush stroke with round ends, running smoothly through the points, or straight from one
 * to the next when `sharp`. Edge points that fall inside the stroke, as on the inner side of a tight
 * bend, are dropped so the outline is clean.
 */
export function strokeOutline(
  points: readonly Point[],
  width: number,
  sharp = false,
): Contour | undefined {
  const radius = width / 2;
  const [first] = points;
  if (!first || radius <= 0) return undefined;
  const line = sharp ? straightPath(points) : smoothPath(points);
  if (!line) return circle(first, radius);

  const samples = roundTurns(withNormals(flatten(line, width * SPACING)));
  const [start] = samples;
  const end = samples[samples.length - 1];
  if (!start || !end) return undefined;

  const isOnEdge = (edge: Point) =>
    samples.every(({ point }) => distance(point, edge) >= radius * INSIDE_TOLERANCE);
  const left = samples.map((sample) => offset(sample, radius));
  const right = samples.map((sample) => offset(sample, -radius)).reverse();
  const backwards: Sample = {
    point: start.point,
    normal: { x: -start.normal.x, y: -start.normal.y },
  };
  return polygon(
    [...left, ...cap(end, radius), ...right, ...cap(backwards, radius)].filter(isOnEdge),
  );
}
