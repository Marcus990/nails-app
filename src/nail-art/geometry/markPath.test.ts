import { NAIL_LENGTHS, NAIL_SHAPES, type Mark } from '@/domain/types';

import { nailSize } from './coordinates';
import { markFillRule, markPath } from './markPath';
import { bounds, isClosedFinitePath, pathPoints } from './testing/pathPoints';

const size = { width: 100, height: 200 };
const center = { x: 0.5, y: 0.5 };
const triangle = [
  { x: 0.2, y: 0.2 },
  { x: 0.8, y: 0.2 },
  { x: 0.5, y: 0.8 },
];

/** At least one of every kind; the type makes a new kind of mark fail to compile here. */
const SAMPLES: { [K in Mark['kind']]: Extract<Mark, { kind: K }>[] } = {
  fill: [{ kind: 'fill' }],
  french: [
    { kind: 'french', depth: 0.3, style: 'smile' },
    { kind: 'french', depth: 0.8, style: 'v' },
    { kind: 'french', depth: 1, style: 'side-left' },
    { kind: 'french', depth: 1, style: 'side-right' },
  ],
  dots: [{ kind: 'dots', centers: triangle, radius: 0.1 }],
  stroke: [
    { kind: 'stroke', points: triangle, width: 0.06 },
    { kind: 'stroke', points: triangle, width: 0.06, sharp: true },
    { kind: 'stroke', points: [center], width: 0.1 },
  ],
  flower: [3, 5, 8].map((petals) => ({ kind: 'flower', center, radius: 0.3, petals })),
  heart: [{ kind: 'heart', center, radius: 0.3 }],
  star: [
    { kind: 'star', center, radius: 0.3, points: 4 },
    { kind: 'star', center, radius: 0.3, points: 5 },
  ],
  bow: [{ kind: 'bow', center, radius: 0.3 }],
  leaf: [{ kind: 'leaf', base: center, length: 0.4, angle: 30 }],
  checks: [{ kind: 'checks', columns: 4 }],
  bands: [
    { kind: 'bands', direction: 'horizontal', count: 3, width: 0.1 },
    { kind: 'bands', direction: 'vertical', count: 2, width: 0.1 },
  ],
  blob: [{ kind: 'blob', points: triangle }],
  contour: [{ kind: 'contour', loops: [triangle] }],
};
const marks: Mark[] = Object.values(SAMPLES).flat();

const cases = NAIL_SHAPES.flatMap((shape) =>
  NAIL_LENGTHS.flatMap((length) => marks.map((mark) => ({ shape, length, mark }))),
);

function subpaths(path: string): string[] {
  return path.match(/M[^M]+/g) ?? [];
}

function boxOf(mark: Mark) {
  return bounds(pathPoints(markPath(mark, size)));
}

describe('markPath', () => {
  it.each(cases)('draws $mark.kind on a $length $shape nail', ({ length, mark }) => {
    const nail = nailSize(length, 90);
    const path = markPath(mark, nail);
    const box = bounds(pathPoints(path));

    expect(isClosedFinitePath(path)).toBe(true);
    // All samples are placed so that they fit the nail; allow for rounding.
    expect(box.left).toBeGreaterThanOrEqual(-0.01);
    expect(box.top).toBeGreaterThanOrEqual(-0.01);
    expect(box.right).toBeLessThanOrEqual(nail.width + 0.01);
    expect(box.bottom).toBeLessThanOrEqual(nail.height + 0.01);
  });

  it('fills the whole box', () => {
    expect(markPath({ kind: 'fill' }, size)).toBe('M0 0L100 0L100 200L0 200Z');
  });

  it('measures a radius in nail widths and a position in nail space', () => {
    expect(boxOf({ kind: 'dots', centers: [{ x: 0.5, y: 0.25 }], radius: 0.1 })).toEqual({
      left: 40,
      right: 60,
      top: 40,
      bottom: 60,
    });
  });

  it.each([...SAMPLES.heart, ...SAMPLES.star, ...SAMPLES.bow, ...SAMPLES.flower])(
    'keeps a $kind within its radius',
    (mark) => {
      const distances = pathPoints(markPath(mark, size)).map(({ x, y }) =>
        Math.hypot(x - 50, y - 100),
      );
      expect(Math.max(...distances)).toBeLessThanOrEqual(30.5);
      expect(Math.max(...distances)).toBeGreaterThan(25);
    },
  );

  describe('french', () => {
    const lowestAt = (mark: Mark, x: number) =>
      Math.max(
        ...pathPoints(markPath(mark, size))
          .filter((point) => Math.abs(point.x - x) < 0.5)
          .map(({ y }) => y),
      );

    it('reaches its depth in the middle and further down the sides for a smile', () => {
      const smile: Mark = { kind: 'french', depth: 0.3, style: 'smile' };
      expect(lowestAt(smile, 50)).toBeCloseTo(30);
      expect(lowestAt(smile, 0)).toBeGreaterThan(30);
      expect(lowestAt(smile, 0)).toBeCloseTo(lowestAt(smile, 100));
    });

    it('is deepest in the middle for a v', () => {
      const v: Mark = { kind: 'french', depth: 0.8, style: 'v' };
      expect(lowestAt(v, 50)).toBeCloseTo(80);
      expect(lowestAt(v, 0)).toBeLessThan(80);
    });

    it.each([
      { style: 'side-right', deep: 100, shallow: 0 },
      { style: 'side-left', deep: 0, shallow: 100 },
    ] as const)('is deepest on its own side for $style', ({ style, deep, shallow }) => {
      const side: Mark = { kind: 'french', depth: 1, style };
      expect(lowestAt(side, deep)).toBeCloseTo(100);
      expect(lowestAt(side, shallow)).toBeLessThan(50);
    });
  });

  describe('stroke', () => {
    it('surrounds a straight line with round ends', () => {
      const box = boxOf({
        kind: 'stroke',
        points: [
          { x: 0.5, y: 0.25 },
          { x: 0.5, y: 0.75 },
        ],
        width: 0.2,
      });
      expect(box.left).toBeCloseTo(40);
      expect(box.right).toBeCloseTo(60);
      expect(box.top).toBeCloseTo(40);
      expect(box.bottom).toBeCloseTo(160);
    });

    it('turns a single tap into a dot', () => {
      const box = boxOf({ kind: 'stroke', points: [center], width: 0.2 });
      expect(box).toEqual({ left: 40, right: 60, top: 90, bottom: 110 });
    });

    it('runs straight between the corners of a sharp line', () => {
      const corners = [
        { x: 0.2, y: 0.2 },
        { x: 0.8, y: 0.2 },
        { x: 0.8, y: 0.8 },
      ];
      const boxes = [false, true].map((sharp) =>
        boxOf({ kind: 'stroke', points: corners, width: 0.1, sharp }),
      );
      // A smooth line swings out past its corner. A sharp one stays within its own width.
      expect(boxes[0]!.right).toBeGreaterThan(85.5);
      expect(boxes[1]).toMatchObject({ left: 15, right: 85, top: 35, bottom: 165 });
    });

    it('keeps the outline outside the stroke on a tight bend', () => {
      const path = markPath(
        {
          kind: 'stroke',
          points: [
            { x: 0.3, y: 0.6 },
            { x: 0.5, y: 0.3 },
            { x: 0.7, y: 0.6 },
          ],
          width: 0.2,
        },
        size,
      );
      const bend = { x: 50, y: 60 };
      const distances = pathPoints(path).map(({ x, y }) => Math.hypot(x - bend.x, y - bend.y));
      expect(Math.min(...distances)).toBeGreaterThanOrEqual(9.7);
    });
  });

  it('alternates checks and trims the last row to the nail', () => {
    const path = markPath({ kind: 'checks', columns: 2 }, { width: 100, height: 120 });
    expect(path).toBe(
      'M0 0L50 0L50 50L0 50ZM50 50L100 50L100 100L50 100ZM0 100L50 100L50 120L0 120Z',
    );
  });

  it('spreads bands evenly', () => {
    const mark: Mark = { kind: 'bands', direction: 'vertical', count: 2, width: 0.1 };
    expect(markPath(mark, size)).toBe('M20 0L30 0L30 200L20 200ZM70 0L80 0L80 200L70 200Z');
  });

  it('never lets bands overlap', () => {
    const mark: Mark = { kind: 'bands', direction: 'vertical', count: 2, width: 3 };
    expect(markPath(mark, size)).toBe('M0 0L50 0L50 200L0 200ZM50 0L100 0L100 200L50 200Z');
  });

  it('points a leaf to the tip at 0 degrees and to the right at 90', () => {
    const leaf = { kind: 'leaf', base: center, length: 0.4 } as const;
    expect(boxOf({ ...leaf, angle: 0 }).top).toBeCloseTo(60);
    expect(boxOf({ ...leaf, angle: 90 }).right).toBeCloseTo(90);
  });

  it('draws one closed loop per traced contour and skips loops without an area', () => {
    const path = markPath({ kind: 'contour', loops: [triangle, triangle.slice(0, 2)] }, size);
    expect(subpaths(path)).toEqual(['M20 40L80 40L50 160Z']);
  });

  it.each<Mark>([
    { kind: 'dots', centers: [], radius: 0.1 },
    { kind: 'stroke', points: [], width: 0.1 },
    { kind: 'stroke', points: triangle, width: 0 },
    { kind: 'bands', direction: 'horizontal', count: 0, width: 0.1 },
    { kind: 'blob', points: triangle.slice(0, 2) },
    { kind: 'contour', loops: [] },
  ])('draws nothing for an empty $kind', (mark) => {
    expect(markPath(mark, size)).toBe('');
  });
});

describe('markFillRule', () => {
  it('uses even-odd only for traced contours, which may have holes', () => {
    const evenOdd = marks.filter((mark) => markFillRule(mark) === 'evenOdd');
    expect(evenOdd.map(({ kind }) => kind)).toEqual(['contour']);
  });
});
