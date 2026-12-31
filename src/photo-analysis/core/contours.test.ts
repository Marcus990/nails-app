import type { Point } from '@/domain/types';
import { loopLength, signedArea, traceContour, traceLoops } from './contours';

const WIDTH = 60;
const HEIGHT = 90;
const everywhere = new Uint8Array(WIDTH * HEIGHT).fill(1);

const draw = (covers: (x: number, y: number) => boolean) =>
  Uint8Array.from({ length: WIDTH * HEIGHT }, (_, cell) =>
    covers((cell % WIDTH) + 0.5, Math.floor(cell / WIDTH) + 0.5) ? 1 : 0,
  );
const trace = (covers: (x: number, y: number) => boolean) =>
  traceContour(draw(covers), everywhere, WIDTH);
const inCells = (loop: Point[]) => loop.map(({ x, y }) => ({ x: x * WIDTH, y: y * HEIGHT }));

describe('traceLoops', () => {
  it('keeps shapes that only touch at a corner separate', () => {
    const loops = traceLoops(Uint8Array.from([1, 0, 0, 1]), 2);
    expect(loops.map(({ cell }) => cell)).toEqual([0, 3]);
  });
});

describe('traceContour', () => {
  it('turns a circle into a smooth loop of the same size and place', () => {
    const radius = 10;
    const loops = trace((x, y) => Math.hypot(x - 20, y - 50) <= radius);
    expect(loops).toHaveLength(1);
    const loop = inCells(loops[0]!);
    loop.forEach(({ x, y }) =>
      expect(Math.abs(Math.hypot(x - 20, y - 50) - radius)).toBeLessThan(0.8),
    );
    expect(Math.abs(signedArea(loop) / (Math.PI * radius ** 2) - 1)).toBeLessThan(0.05);
    expect(Math.abs(loopLength(loop) / (2 * Math.PI * radius) - 1)).toBeLessThan(0.05);
    expect(loop.length).toBeLessThan(40);
  });

  it('adds holes as separate loops running the other way', () => {
    const loops = trace((x, y) => {
      const distance = Math.hypot(x - 30, y - 45);
      return distance <= 20 && distance >= 8;
    });
    expect(loops.map((loop) => Math.sign(signedArea(loop)))).toEqual([1, -1]);
  });

  it('keeps square corners where a shape runs off the nail', () => {
    const [loop] = trace((_, y) => y < 30);
    expect(loop).toEqual(
      expect.arrayContaining([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ]),
    );
    const lowest = Math.max(...loop!.map(({ y }) => y));
    expect(lowest).toBeCloseTo(30 / HEIGHT, 2);
  });

  it('extends a shape past a mask that is narrower than the grid', () => {
    const mask = draw((x) => x > 10 && x < 50);
    const [loop] = traceContour(
      draw((_, y) => y < 30),
      mask,
      WIDTH,
    );
    expect(Math.min(...loop!.map(({ x }) => x))).toBe(0);
    expect(Math.max(...loop!.map(({ x }) => x))).toBe(1);
  });

  it('returns nothing for an empty shape', () => {
    expect(trace(() => false)).toEqual([]);
  });
});
