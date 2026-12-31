import { NAIL_LENGTHS, NAIL_SHAPES, type NailShape } from '@/domain/types';

import { nailSize } from './coordinates';
import { nailOutlinePath } from './nailOutline';
import { bounds, isClosedFinitePath, pathPoints } from './testing/pathPoints';

const WIDTH = 100;
const cases = NAIL_SHAPES.flatMap((shape) => NAIL_LENGTHS.map((length) => ({ shape, length })));

/** Width of the nail a short way below the tip. */
function tipWidth(shape: NailShape): number {
  const near = pathPoints(nailOutlinePath(shape, nailSize('long', WIDTH))).filter(
    ({ y }) => y <= WIDTH * 0.1,
  );
  const { left, right } = bounds(near);
  return right - left;
}

describe('nailOutlinePath', () => {
  it.each(cases)('$shape $length exactly fills its size box', ({ shape, length }) => {
    const size = nailSize(length, WIDTH);
    const path = nailOutlinePath(shape, size);
    const box = bounds(pathPoints(path));

    expect(isClosedFinitePath(path)).toBe(true);
    expect(box.left).toBeCloseTo(0);
    expect(box.top).toBeCloseTo(0);
    expect(box.right).toBeCloseTo(size.width);
    expect(box.bottom).toBeCloseTo(size.height);
  });

  it.each(cases)('$shape $length is symmetrical', ({ shape, length }) => {
    const points = pathPoints(nailOutlinePath(shape, nailSize(length, WIDTH)));
    const has = (x: number, y: number) =>
      points.some((point) => Math.hypot(point.x - x, point.y - y) < 0.01);
    expect(points.every(({ x, y }) => has(WIDTH - x, y))).toBe(true);
  });

  it('narrows the tip from square to stiletto', () => {
    const widths = (['square', 'coffin', 'almond', 'stiletto'] as const).map(tipWidth);
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
    expect(new Set(widths).size).toBe(widths.length);
  });
});
