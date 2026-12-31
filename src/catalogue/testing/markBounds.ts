import type { Mark, Point } from '@/domain/types';

import { MEDIUM_NAIL_ASPECT } from '../builders/nailSpace';

function corners(center: Point, radius: number): Point[] {
  const down = radius / MEDIUM_NAIL_ASPECT;
  return [
    { x: center.x - radius, y: center.y - down },
    { x: center.x + radius, y: center.y + down },
  ];
}

/**
 * Points that must lie on the nail. Hearts, stars and bows are single motifs, so all of the shape
 * must fit. Dots and flowers may be cut off by the edge, so only their centres count.
 */
export function anchorPoints(mark: Mark): Point[] {
  switch (mark.kind) {
    case 'dots':
      return mark.centers;
    case 'stroke':
      return mark.points;
    case 'flower':
      return [mark.center];
    case 'heart':
    case 'star':
    case 'bow':
      return corners(mark.center, mark.radius);
    case 'leaf':
      return [mark.base];
    case 'contour':
      return mark.loops.flat();
    case 'blob':
      return [averagePoint(mark.points)];
    case 'fill':
    case 'french':
    case 'checks':
    case 'bands':
      return [];
  }
}

function averagePoint(points: Point[]): Point {
  const sum = points.reduce((total, { x, y }) => ({ x: total.x + x, y: total.y + y }), {
    x: 0,
    y: 0,
  });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/** Allows for rounding where a point is meant to sit exactly on the edge. */
const TOLERANCE = 1e-9;

export function isOnNail({ x, y }: Point): boolean {
  return [x, y].every((value) => value >= -TOLERANCE && value <= 1 + TOLERANCE);
}
