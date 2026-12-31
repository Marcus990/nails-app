import type { Point } from '@/domain/types';

/** A straight line to `to`, or a cubic curve when the two control points are given. */
export type Segment = { to: Point; via?: readonly [Point, Point] };

export type OpenPath = { start: Point; segments: Segment[] };

/** An `OpenPath` whose end is joined back to its start. */
export type Contour = OpenPath & { closed: true };

export type Placement = {
  center: Point;
  scale: number;
  /** Clockwise, in degrees. */
  rotation?: number;
};

/** Cubic control distance that makes four curves look like a circle of radius 1. */
const CIRCLE_CONTROL = 0.5523;
const DECIMALS = 3;

export function closeContour(path: OpenPath): Contour {
  return { ...path, closed: true };
}

export function mapContour(contour: Contour, map: (point: Point) => Point): Contour {
  return {
    ...contour,
    start: map(contour.start),
    segments: contour.segments.map(({ to, via }) =>
      via ? { to: map(to), via: [map(via[0]), map(via[1])] } : { to: map(to) },
    ),
  };
}

/** Moves a contour drawn around the origin to its place on the nail. */
export function placeContour(
  contour: Contour,
  { center, scale, rotation = 0 }: Placement,
): Contour {
  const radians = (rotation * Math.PI) / 180;
  const cos = Math.cos(radians) * scale;
  const sin = Math.sin(radians) * scale;
  return mapContour(contour, ({ x, y }) => ({
    x: center.x + x * cos - y * sin,
    y: center.y + x * sin + y * cos,
  }));
}

export function polygon(points: readonly Point[]): Contour | undefined {
  const [start, ...rest] = points;
  return start && closeContour({ start, segments: rest.map((to) => ({ to })) });
}

export function rectangle(x: number, y: number, width: number, height: number): Contour {
  return closeContour({
    start: { x, y },
    segments: [
      { to: { x: x + width, y } },
      { to: { x: x + width, y: y + height } },
      { to: { x, y: y + height } },
    ],
  });
}

const UNIT_CIRCLE = closeContour({
  start: { x: 0, y: -1 },
  segments: [
    {
      via: [
        { x: CIRCLE_CONTROL, y: -1 },
        { x: 1, y: -CIRCLE_CONTROL },
      ],
      to: { x: 1, y: 0 },
    },
    {
      via: [
        { x: 1, y: CIRCLE_CONTROL },
        { x: CIRCLE_CONTROL, y: 1 },
      ],
      to: { x: 0, y: 1 },
    },
    {
      via: [
        { x: -CIRCLE_CONTROL, y: 1 },
        { x: -1, y: CIRCLE_CONTROL },
      ],
      to: { x: -1, y: 0 },
    },
    {
      via: [
        { x: -1, y: -CIRCLE_CONTROL },
        { x: -CIRCLE_CONTROL, y: -1 },
      ],
      to: { x: 0, y: -1 },
    },
  ],
});

export function circle(center: Point, radius: number): Contour {
  return placeContour(UNIT_CIRCLE, { center, scale: radius });
}

/**
 * Completes a shape that is symmetrical about x = 0. `right` runs from the top to the bottom of
 * the centre line through positive x; the left side is its reflection, drawn back to the top.
 */
export function mirrorToContour(right: OpenPath): Contour {
  const reflect = ({ x, y }: Point): Point => ({ x: -x, y });
  const starts = [right.start, ...right.segments.map((segment) => segment.to)];
  const left = right.segments
    .map(({ via }, index): Segment => {
      const to = reflect(starts[index] ?? right.start);
      return via ? { to, via: [reflect(via[1]), reflect(via[0])] } : { to };
    })
    .reverse();
  return closeContour({ start: right.start, segments: [...right.segments, ...left] });
}

function formatNumber(value: number): string {
  // Adding zero turns -0 into 0.
  return String(Number(value.toFixed(DECIMALS)) + 0);
}

function formatPoint({ x, y }: Point): string {
  return `${formatNumber(x)} ${formatNumber(y)}`;
}

function formatSegment({ to, via }: Segment): string {
  return via
    ? `C${formatPoint(via[0])} ${formatPoint(via[1])} ${formatPoint(to)}`
    : `L${formatPoint(to)}`;
}

/** SVG path data for the given contours. */
export function toSvgPath(contours: readonly Contour[]): string {
  return contours
    .map(({ start, segments }) => `M${formatPoint(start)}${segments.map(formatSegment).join('')}Z`)
    .join('');
}
