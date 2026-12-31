import { NAIL_ASPECT, type Point } from '@/domain/types';

/** Height of a medium nail in nail widths. Every catalogue guide is drawn for a medium nail. */
export const MEDIUM_NAIL_ASPECT = NAIL_ASPECT.medium;

/** Moves a point by distances measured in nail widths, so motifs keep their proportions. */
export function offset(origin: Point, right: number, down: number): Point {
  return { x: origin.x + right, y: origin.y + down / MEDIUM_NAIL_ASPECT };
}

/** A point `distance` nail widths away. 0° points at the tip and angles turn clockwise. */
export function polar(origin: Point, degrees: number, distance: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return offset(origin, Math.sin(radians) * distance, -Math.cos(radians) * distance);
}

/** `count` angles spread evenly around a full turn. */
export function anglesAround(count: number, start = 0): number[] {
  return Array.from({ length: count }, (_, index) => start + (index * 360) / count);
}
