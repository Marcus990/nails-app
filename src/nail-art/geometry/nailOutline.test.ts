import { NAIL_LENGTHS, NAIL_SHAPES, type NailShape, type Point } from '@/domain/types';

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

/** Largest change of direction from one point of a closed outline to the next, in degrees. */
function sharpestTurn(points: Point[]): number {
  const directions = points.flatMap((point, index) => {
    const next = points[(index + 1) % points.length] ?? point;
    const [across, down] = [next.x - point.x, next.y - point.y];
    return across === 0 && down === 0 ? [] : Math.atan2(down, across);
  });
  const turns = directions.map((direction, index) => {
    const turn = (directions[(index + 1) % directions.length] ?? direction) - direction;
    return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
  });
  return (Math.max(...turns) * 180) / Math.PI;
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

  // A stiletto is pointed, so only its tip may turn sharply.
  it.each(cases.filter(({ shape }) => shape !== 'stiletto'))(
    '$shape $length turns gradually, without a visible angle',
    ({ shape, length }) => {
      const path = nailOutlinePath(shape, nailSize(length, 1000));
      expect(sharpestTurn(pathPoints(path, 200))).toBeLessThan(2);
    },
  );

  it('narrows the tip from square to stiletto', () => {
    const widths = (['square', 'coffin', 'almond', 'stiletto'] as const).map(tipWidth);
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
    expect(new Set(widths).size).toBe(widths.length);
  });
});
