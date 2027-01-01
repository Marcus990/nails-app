import type { Point } from '@/domain/types';
import { fillUnknown, UNKNOWN } from './grid';

/** Taubin smoothing: a shrinking pass, then a slightly stronger growing pass that undoes it. */
const SMOOTHING_ROUNDS = 20;
const SHRINK = 0.5;
const GROW = -0.53;
/** How far, in cells, simplification may move the line. A tenth of a millimetre is about 0.8. */
const SIMPLIFY_TOLERANCE = 0.25;
/** Extra cells around the grid, so that smoothing does not round off shapes at the nail's edge. */
const PADDING = 4;
/** Loops smaller than this, in cells, are smoothing leftovers. */
const MIN_LOOP_AREA = 2;
/** Fewer points enclose nothing. */
const MIN_LOOP_POINTS = 3;
/** Nail-space decimals: finer than a pixel at any size the app draws. */
const PRECISION = 1e4;

export type TracedLoop = {
  /** A cell of the shape that this loop runs along. */
  cell: number;
  /** In cells, with whole numbers on cell corners. */
  points: Point[];
};

/** Right, down, left, up; turning right adds one. */
const DIRECTIONS = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
] as const;
const RIGHT = 0;

/** For each cell corner, the directions in which the shape's border leaves it, as bits. */
function borderDirections(filled: Uint8Array, width: number, height: number): Uint8Array {
  const stride = width + 1;
  const exits = new Uint8Array(stride * (height + 1));
  const isFilled = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && filled[y * width + x] === 1;
  const addExit = (x: number, y: number, direction: number) => {
    const corner = y * stride + x;
    exits[corner] = (exits[corner] ?? 0) | (1 << direction);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (filled[y * width + x] !== 1) continue;
      // Clockwise around each cell, so the shape is always on the right-hand side.
      if (!isFilled(x, y - 1)) addExit(x, y, 0);
      if (!isFilled(x + 1, y)) addExit(x + 1, y, 1);
      if (!isFilled(x, y + 1)) addExit(x + 1, y + 1, 2);
      if (!isFilled(x - 1, y)) addExit(x, y + 1, 3);
    }
  }
  return exits;
}

/** Follows every border of the filled cells: outlines clockwise and holes anticlockwise. */
export function traceLoops(filled: Uint8Array, width: number): TracedLoop[] {
  const height = filled.length / width;
  const stride = width + 1;
  const exits = borderDirections(filled, width, height);
  const loops: TracedLoop[] = [];
  for (let start = 0; start < exits.length; start++) {
    // Every loop has a rightward part, which runs along the top of a filled cell.
    while (((exits[start] ?? 0) & (1 << RIGHT)) !== 0) {
      const x = start % stride;
      const y = Math.floor(start / stride);
      const points: Point[] = [];
      let corner = start;
      let direction = RIGHT;
      do {
        exits[corner] = (exits[corner] ?? 0) & ~(1 << direction);
        const step = DIRECTIONS[direction] ?? DIRECTIONS[RIGHT];
        // Middles of cell sides already cut the corners off the staircase.
        points.push({
          x: (corner % stride) + step.x / 2,
          y: Math.floor(corner / stride) + step.y / 2,
        });
        corner += step.y * stride + step.x;
        // Where two cells meet at a corner, turning right keeps them separate.
        const turn = [1, 0, 3].find(
          (change) => ((exits[corner] ?? 0) & (1 << ((direction + change) % 4))) !== 0,
        );
        if (turn === undefined) break;
        direction = (direction + turn) % 4;
      } while (corner !== start || direction !== RIGHT);
      loops.push({ cell: y * width + x, points });
    }
  }
  return loops;
}

function relax(points: Point[], amount: number): Point[] {
  return points.map((point, index) => {
    const before = points.at(index - 1) ?? point;
    const after = points[(index + 1) % points.length] ?? point;
    return {
      x: point.x + amount * ((before.x + after.x) / 2 - point.x),
      y: point.y + amount * ((before.y + after.y) / 2 - point.y),
    };
  });
}

/** Smooths a closed loop without shrinking it. */
export function smoothLoop(points: Point[]): Point[] {
  let result = points;
  for (let round = 0; round < SMOOTHING_ROUNDS; round++)
    result = relax(relax(result, SHRINK), GROW);
  return result;
}

export function distanceToSegment(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const along =
    lengthSquared === 0 ? 0 : ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared;
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
}

/** Ramer-Douglas-Peucker, leaving out the last point. */
function simplifyLine(points: Point[]): Point[] {
  const [start, end] = [points[0], points.at(-1)];
  if (!start || !end || points.length < 3) return points.slice(0, 1);
  let farthest = 0;
  let distance = SIMPLIFY_TOLERANCE;
  points.forEach((point, index) => {
    const offset = distanceToSegment(point, start, end);
    if (offset <= distance) return;
    distance = offset;
    farthest = index;
  });
  if (farthest === 0) return [start];
  return [...simplifyLine(points.slice(0, farthest + 1)), ...simplifyLine(points.slice(farthest))];
}

/** Simplifies a closed loop by splitting it at the point farthest from its start. */
function simplifyLoop(points: Point[]): Point[] {
  const start = points[0];
  if (!start) return [];
  let opposite = 0;
  let distance = 0;
  points.forEach((point, index) => {
    const offset = Math.hypot(point.x - start.x, point.y - start.y);
    if (offset <= distance) return;
    distance = offset;
    opposite = index;
  });
  return [
    ...simplifyLine(points.slice(0, opposite + 1)),
    ...simplifyLine([...points.slice(opposite), start]),
  ];
}

/** Positive for outlines and negative for holes, in the units of the points squared. */
export function signedArea(points: Point[]): number {
  return (
    points.reduce((sum, point, index) => {
      const next = points[(index + 1) % points.length] ?? point;
      return sum + point.x * next.y - next.x * point.y;
    }, 0) / 2
  );
}

export function loopLength(points: Point[]): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length] ?? point;
    return sum + Math.hypot(next.x - point.x, next.y - point.y);
  }, 0);
}

/**
 * Continues the shape past the nail's outline, to the edges of a slightly larger grid. The nail's
 * outline then clips it, so no slivers of base colour show between the shape and the outline.
 */
function extendPastOutline(
  filled: Uint8Array,
  mask: Uint8Array,
  width: number,
): { filled: Uint8Array; width: number } {
  const height = filled.length / width;
  const paddedWidth = width + 2 * PADDING;
  const padded = new Uint8Array(paddedWidth * (height + 2 * PADDING)).fill(UNKNOWN);
  filled.forEach((value, cell) => {
    if (mask[cell] !== 1) return;
    const x = (cell % width) + PADDING;
    const y = Math.floor(cell / width) + PADDING;
    padded[y * paddedWidth + x] = value;
  });
  return { filled: fillUnknown(padded, paddedWidth), width: paddedWidth };
}

/** Traces filled cells into smooth closed loops in nail space, for the even-odd fill rule. */
export function traceContour(filled: Uint8Array, mask: Uint8Array, width: number): Point[][] {
  const height = filled.length / width;
  const extended = extendPastOutline(filled, mask, width);
  const clamp = (value: number, size: number) => Math.min(size, Math.max(0, value - PADDING));
  const toNail = (value: number, size: number) =>
    Math.round((value / size) * PRECISION) / PRECISION;
  return traceLoops(extended.filled, extended.width)
    .map(({ points }) => smoothLoop(points))
    .map((points) => points.map(({ x, y }) => ({ x: clamp(x, width), y: clamp(y, height) })))
    .filter((points) => Math.abs(signedArea(points)) >= MIN_LOOP_AREA)
    .map((points) =>
      simplifyLoop(points).map(({ x, y }) => ({
        x: toNail(x, width),
        y: toNail(y, height),
      })),
    )
    .filter((loop) => loop.length >= MIN_LOOP_POINTS);
}
