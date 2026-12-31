import type { Point } from '@/domain/types';

/**
 * Points along SVG path data made of M, L, C and Z commands, for checking bounds in tests. Each
 * curve gives `samples` points.
 */
export function pathPoints(path: string, samples = 16): Point[] {
  const points: Point[] = [];
  let from: Point = { x: 0, y: 0 };
  for (const [, command, args = ''] of path.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const values = args.trim().split(/\s+/).filter(Boolean).map(Number);
    const at = (index: number): Point => ({
      x: values[index * 2] ?? NaN,
      y: values[index * 2 + 1] ?? NaN,
    });
    if (command === 'M' || command === 'L') {
      from = at(0);
      points.push(from);
    } else if (command === 'C') {
      const [a, b, c, d] = [from, at(0), at(1), at(2)];
      for (let step = 1; step <= samples; step += 1) {
        const t = step / samples;
        const mix = (axis: 'x' | 'y') =>
          (1 - t) ** 3 * a[axis] +
          3 * (1 - t) ** 2 * t * b[axis] +
          3 * (1 - t) * t ** 2 * c[axis] +
          t ** 3 * d[axis];
        points.push({ x: mix('x'), y: mix('y') });
      }
      from = d;
    }
  }
  return points;
}

export function bounds(points: readonly Point[]) {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

/** True when every subpath is opened, closed and holds only finite numbers. */
export function isClosedFinitePath(path: string): boolean {
  return /^(M[^MZ]+Z)+$/.test(path) && !/NaN|Infinity|undefined/.test(path);
}
