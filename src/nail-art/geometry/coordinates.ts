import { NAIL_ASPECT, type NailLength, type Point } from '@/domain/types';

export type Size = { width: number; height: number };

/** Height divided by width of a nail of the given length. */
export function nailAspect(length: NailLength): number {
  return NAIL_ASPECT[length];
}

export function nailSize(length: NailLength, width: number): Size {
  return { width, height: width * nailAspect(length) };
}

/** Converts a position in nail space (0 to 1 on both axes) to a position in the size box. */
export function toPixels(point: Point, size: Size): Point {
  return { x: point.x * size.width, y: point.y * size.height };
}
