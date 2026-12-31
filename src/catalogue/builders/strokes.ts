import type { Mark, Point } from '@/domain/types';

const CURVE_SEGMENTS = 12;

export function line(from: Point, to: Point, width: number): Mark {
  return { kind: 'stroke', points: [from, to], width };
}

/** Points along a quadratic curve that starts at `from`, bends towards `control` and ends at `to`. */
export function curvePoints(from: Point, control: Point, to: Point): Point[] {
  return Array.from({ length: CURVE_SEGMENTS + 1 }, (_, index) => {
    const t = index / CURVE_SEGMENTS;
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
    return {
      x: a * from.x + b * control.x + c * to.x,
      y: a * from.y + b * control.y + c * to.y,
    };
  });
}

export function curve(from: Point, control: Point, to: Point, width: number): Mark {
  return { kind: 'stroke', points: curvePoints(from, control, to), width };
}
