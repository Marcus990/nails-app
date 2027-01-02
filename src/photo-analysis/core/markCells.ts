import type { Fade, Point } from '@/domain/types';

import { distanceToSegment } from './contours';
import type { DrawnPaint } from './nailDrawing';

type DrawnMark = Exclude<DrawnPaint['mark'], { kind: 'fill' }>;
type MarkOf<Kind extends DrawnMark['kind']> = Extract<DrawnMark, { kind: Kind }>;
type Box = { left: number; right: number; top: number; bottom: number };
/** A shape in cells: a box around it, and whether a point lies in it. */
type Cover = { points: readonly Point[]; margin: number; contains: (point: Point) => boolean };

/** Even-odd rule: counts how often a line to the right crosses the edge. */
function isInLoop(loop: readonly Point[], { x, y }: Point): boolean {
  let inside = false;
  loop.forEach((to, index) => {
    const from = loop.at(index - 1) ?? to;
    if (from.y > y === to.y > y) return;
    if (x < from.x + ((to.x - from.x) * (y - from.y)) / (to.y - from.y)) inside = !inside;
  });
  return inside;
}

function dotsCover({ centers, radius }: MarkOf<'dots'>): Cover {
  return {
    points: centers,
    margin: radius,
    contains: ({ x, y }) =>
      centers.some((center) => Math.hypot(center.x - x, center.y - y) <= radius),
  };
}

function strokeCover({ points, width }: MarkOf<'stroke'>): Cover {
  return {
    points,
    margin: width / 2,
    contains: (point) =>
      points.some(
        (to, index) => distanceToSegment(point, points[index - 1] ?? to, to) <= width / 2,
      ),
  };
}

const loopsCover = (loops: readonly (readonly Point[])[]): Cover => ({
  points: loops.flat(),
  margin: 0,
  contains: (point) => loops.filter((loop) => isInLoop(loop, point)).length % 2 === 1,
});

function coverOf(mark: DrawnMark): Cover {
  switch (mark.kind) {
    case 'dots':
      return dotsCover(mark);
    case 'stroke':
      return strokeCover(mark);
    case 'blob':
      return loopsCover([mark.points]);
    case 'contour':
      return loopsCover(mark.loops);
  }
}

/** Turns nail space and sizes in nail widths into cells. */
function inCells(mark: DrawnMark, width: number, height: number): DrawnMark {
  const scale = ({ x, y }: Point): Point => ({ x: x * width, y: y * height });
  switch (mark.kind) {
    case 'dots':
      return { ...mark, centers: mark.centers.map(scale), radius: mark.radius * width };
    case 'stroke':
      return { ...mark, points: mark.points.map(scale), width: mark.width * width };
    case 'blob':
      return { ...mark, points: mark.points.map(scale) };
    case 'contour':
      return { ...mark, loops: mark.loops.map((loop) => loop.map(scale)) };
  }
}

function boxAround({ points, margin }: Cover, width: number, height: number): Box {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return {
    left: Math.max(0, Math.floor(Math.min(...xs) - margin)),
    right: Math.min(width, Math.ceil(Math.max(...xs) + margin)),
    top: Math.max(0, Math.floor(Math.min(...ys) - margin)),
    bottom: Math.min(height, Math.ceil(Math.max(...ys) + margin)),
  };
}

/**
 * The cells of a nail that a mark covers. Curves are followed from point to point in straight lines:
 * close enough to tell what lies on top of what and how large it is. The app draws the exact shape.
 */
function cellsOfMark(mark: DrawnMark, mask: Uint8Array, width: number): number[] {
  const height = mask.length / width;
  const cover = coverOf(inCells(mark, width, height));
  const { left, right, top, bottom } = boxAround(cover, width, height);
  const cells: number[] = [];
  for (let row = top; row < bottom; row++) {
    for (let column = left; column < right; column++) {
      const cell = row * width + column;
      if (mask[cell] === 1 && cover.contains({ x: column + 0.5, y: row + 0.5 })) cells.push(cell);
    }
  }
  return cells;
}

/** How far a cell is from where a fade starts, in nail widths. */
function distanceFrom(from: Fade['from'], { x, y }: Point, aspect: number): number {
  switch (from) {
    case 'tip':
      return y;
    case 'cuticle':
      return aspect - y;
    case 'center':
      return Math.hypot(x - 0.5, y - aspect / 2);
  }
}

/** Half of the colour is left here, as a share of the fade's extent. */
const HALFWAY = 0.5;

/** `covered` is all that the paint touches, and `showing` where it is the colour that one sees. */
export type PaintedCells = { covered: number[]; showing: number[] };

export function cellsOf(paint: DrawnPaint, mask: Uint8Array, width: number): PaintedCells {
  if (!paint.fade) {
    const cells = cellsOfMark(paint.mark, mask, width);
    return { covered: cells, showing: cells };
  }
  const { from, extent } = paint.fade;
  const aspect = mask.length / width / width;
  const within = (reach: number) =>
    [...mask.keys()].filter((cell) => {
      const x = ((cell % width) + 0.5) / width;
      const y = (Math.floor(cell / width) + 0.5) / width;
      return mask[cell] === 1 && distanceFrom(from, { x, y }, aspect) <= reach;
    });
  return { covered: within(extent), showing: within(extent * HALFWAY) };
}
