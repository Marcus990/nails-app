import type { Point } from '@/domain/types';
import { hexToLab, labDistance } from './color';
import { signedArea } from './contours';
import {
  analyzeNails,
  analyzeNailsInParts,
  DETAILS,
  PhotoAnalysisError,
  type PaintedRegion,
  type PhotoAnalysis,
} from './index';
import {
  ASPECT,
  dots,
  frenchTip,
  horizontalStripe,
  paintNails,
  type FakeNail,
  type PhotoOptions,
} from './testing/paintNails';

const PINK = '#F3C6CF';
const WHITE = '#FAFAFA';
const RED = '#B3122D';
const NAVY = '#1B2A4A';

function analyze(nails: FakeNail[], options?: PhotoOptions): PhotoAnalysis {
  return analyzeNails({ ...paintNails(nails, options), shape: 'square', detail: 'balanced' });
}

/** What is painted as [colour, technique], in order, naming colours by the closest of the given ones. */
function outline({ steps, palette }: PhotoAnalysis, hexes: string[]): string[][] {
  const work = steps.flatMap(({ regions }) => regions);
  const isFirst = ({ swatchId, technique }: PaintedRegion, index: number) =>
    index ===
    work.findIndex((other) => other.swatchId === swatchId && other.technique === technique);
  return work.filter(isFirst).map(({ swatchId, technique }) => {
    const { lab } = palette.find(({ id }) => id === swatchId)!;
    const hex = hexes.find((candidate) => labDistance(hexToLab(candidate), lab) < 5);
    return [hex ?? 'unexpected colour', technique];
  });
}

function loopsOf(analysis: PhotoAnalysis, stepIndex: number, regionIndex = 0): Point[][] {
  const mark = analysis.steps[stepIndex]?.regions[regionIndex]?.mark;
  if (mark?.kind !== 'contour') throw new Error('Expected a contour');
  return mark.loops;
}

function middleOf(loop: Point[]): Point {
  const xs = loop.map(({ x }) => x);
  const ys = loop.map(({ y }) => y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

/** The analysis grid is 96 cells across. */
const halfCell = 0.5 / 96;

const spots = [
  { x: 0.3, y: 0.55 },
  { x: 0.7, y: 0.6 },
  { x: 0.5, y: 0.8 },
];

describe('analyzeNails', () => {
  it('paints one plain nail in one step', () => {
    const analysis = analyze([{ base: RED }]);
    expect(outline(analysis, [RED])).toEqual([[RED, 'base']]);
    expect(analysis.steps[0]?.regions[0]?.mark).toEqual({ kind: 'fill' });
  });

  it('orders a base, a french tip and dots from large to small', () => {
    const nail = { base: PINK, paints: [frenchTip(WHITE, 0.3), dots(NAVY, spots, 0.06)] };
    const analysis = analyze([nail], { noise: 6 });
    expect(outline(analysis, [PINK, WHITE, NAVY])).toEqual([
      [PINK, 'base'],
      [WHITE, 'french-tip'],
      [NAVY, 'dots'],
    ]);
    expect(analysis.steps[2]?.regions[0]?.pieceCount).toBe(3);
  });

  it('traces shapes where they are on the nail', () => {
    const loops = loopsOf(analyze([{ base: PINK, paints: [dots(NAVY, spots, 0.08)] }]), 1);
    expect(loops).toHaveLength(spots.length);
    spots.forEach((spot, index) => {
      const middle = middleOf(loops[index]!);
      expect(Math.hypot(middle.x - spot.x, middle.y - spot.y)).toBeLessThan(0.01);
      const radius = Math.sqrt((Math.abs(signedArea(loops[index]!)) * ASPECT) / Math.PI);
      expect(Math.abs(radius - 0.08)).toBeLessThan(halfCell);
    });
  });

  it('gives the same contours for a rotated nail', () => {
    const nail = { base: PINK, paints: [dots(NAVY, spots, 0.08)] };
    const loops = loopsOf(analyze([{ ...nail, rotation: 0.6 }]), 1);
    spots.forEach((spot, index) => {
      const middle = middleOf(loops[index]!);
      expect(Math.hypot(middle.x - spot.x, middle.y - spot.y)).toBeLessThan(0.015);
    });
  });

  it('recognises stripes as lines', () => {
    const paints = [0.4, 0.6, 0.8].map((y) => horizontalStripe(NAVY, y, 0.05));
    expect(outline(analyze([{ base: WHITE, paints }]), [WHITE, NAVY])).toEqual([
      [WHITE, 'base'],
      [NAVY, 'lines'],
    ]);
  });

  it('shares colours between nails, even when a base is decoration elsewhere', () => {
    const analysis = analyze([
      { base: PINK, paints: [frenchTip(RED, 0.3)] },
      { base: RED, paints: [dots(PINK, spots, 0.06)] },
    ]);
    expect(analysis.palette).toHaveLength(2);
    expect(outline(analysis, [PINK, RED])).toEqual(
      expect.arrayContaining([
        [PINK, 'base'],
        [RED, 'base'],
        [RED, 'french-tip'],
        [PINK, 'dots'],
      ]),
    );
    expect(analysis.steps).toHaveLength(3);
    const tip = analysis.steps.findIndex(({ regions }) =>
      regions.some(({ technique }) => technique === 'french-tip'),
    );
    expect(
      Math.max(
        ...loopsOf(analysis, tip)
          .flat()
          .map(({ y }) => y),
      ),
    ).toBeLessThan(0.4);
  });

  it('fills a shape in underneath the ones painted on top of it', () => {
    const paints = [dots(WHITE, [{ x: 0.5, y: 0.6 }], 0.3), dots(NAVY, [{ x: 0.5, y: 0.6 }], 0.1)];
    const analysis = analyze([{ base: PINK, paints }]);
    expect(outline(analysis, [PINK, WHITE, NAVY]).map(([hex]) => hex)).toEqual([PINK, WHITE, NAVY]);
    expect(loopsOf(analysis, 1)).toHaveLength(1);
  });

  it('leaves holes open where the base shows through', () => {
    const ring = {
      hex: NAVY,
      covers: (x: number, y: number) => Math.abs(Math.hypot(x - 0.5, y - 0.8) - 0.25) < 0.05,
    };
    expect(loopsOf(analyze([{ base: PINK, paints: [ring] }]), 1)).toHaveLength(2);
  });

  it.each([RED, NAVY, PINK])('ignores shading on %s', (base) => {
    const analysis = analyze([{ base, light: ({ x }) => 1 - 0.35 * x }], { noise: 5 });
    expect(analysis.steps.map(({ id }) => id)).toEqual(['base']);
  });

  it('accepts a blurry photo', () => {
    const nail = { base: PINK, paints: [frenchTip(NAVY, 0.35)] };
    const analysis = analyze([nail], { blurRadius: 4, noise: 4 });
    expect(outline(analysis, [PINK, NAVY])).toEqual([
      [PINK, 'base'],
      [NAVY, 'french-tip'],
    ]);
  });

  it.each(DETAILS)('gives the same result every time at %s detail', (detail) => {
    const photo = paintNails([{ base: PINK, paints: [dots(NAVY, spots, 0.07)] }], { noise: 20 });
    const run = () => analyzeNails({ ...photo, shape: 'almond', detail });
    expect(run()).toEqual(run());
  });

  it('uses a mask supplied by the caller', () => {
    const photo = paintNails([{ base: PINK, paints: [frenchTip(NAVY, 0.3)] }]);
    const analysis = analyzeNails({
      ...photo,
      shape: 'square',
      detail: 'balanced',
      createMask:
        () =>
        ({ x, y }) =>
          x > 0.1 && x < 0.9 && y > 0.5 && y < 1,
    });
    expect(analysis.steps).toHaveLength(1);
  });

  // Compared with a single nail, because a time limit in seconds depends on the machine.
  it('takes time in proportion to the number of nails', () => {
    const nail = { base: PINK, paints: [frenchTip(WHITE, 0.3), dots(NAVY, spots, 0.06)] };
    const fastestRun = (nailCount: number) => {
      const photo = paintNails(Array(nailCount).fill(nail), { noise: 10, nailWidth: 240 });
      // The fastest of a few runs, so that other work on the machine does not fail the test.
      const times = [1, 2, 3].map(() => {
        const start = performance.now();
        analyzeNails({ ...photo, shape: 'almond', detail: 'detailed' });
        return performance.now() - start;
      });
      return Math.min(...times);
    };
    const [one, five] = [fastestRun(1), fastestRun(5)];
    // Five times is proportional. Work that grew with the square would take 25 times as long.
    expect(five / one).toBeLessThan(12);
  });
});

describe('analyzeNailsInParts', () => {
  const input = {
    ...paintNails([{ base: PINK, paints: [dots(NAVY, spots, 0.08)] }, { base: RED }]),
    shape: 'square',
    detail: 'balanced',
  } as const;

  it('finds the same as analyzeNails', async () => {
    await expect(analyzeNailsInParts(input, () => false)).resolves.toEqual(analyzeNails(input));
  });

  it('lets other work run in between', async () => {
    let turns = 0;
    const timer = setInterval(() => turns++, 0);
    await analyzeNailsInParts(input, () => false);
    clearInterval(timer);
    expect(turns).toBeGreaterThan(input.frames.length);
  });

  it('stops once it is cancelled', async () => {
    let checks = 0;
    await expect(analyzeNailsInParts(input, () => ++checks > 2)).resolves.toBeUndefined();
    expect(checks).toBe(3);
  });

  it('rejects invalid input', async () => {
    await expect(analyzeNailsInParts({ ...input, frames: [] }, () => false)).rejects.toMatchObject({
      code: 'no-frames',
    });
  });
});

describe('invalid input', () => {
  const { image, frames } = paintNails([{ base: PINK }, { base: RED }]);
  const [first, second] = [frames[0]!, frames[1]!];

  it.each([
    ['no-frames', image, []],
    ['too-many-frames', image, [first, first, first, first, first, first]],
    ['repeated-finger', image, [first, { ...second, finger: first.finger }]],
    ['invalid-frame', image, [{ ...first, width: 0 }]],
    ['invalid-frame', image, [{ ...first, rotation: Number.NaN }]],
    ['frame-outside-image', image, [{ ...first, center: { x: 2, y: 0.5 } }]],
    ['invalid-image', { ...image, data: new Uint8Array(3) }, [first]],
    ['invalid-image', { width: 0, height: 0, data: new Uint8Array() }, [first]],
  ] as const)('reports %s', (code, badImage, badFrames) => {
    const run = () =>
      analyzeNails({ image: badImage, frames: badFrames, shape: 'round', detail: 'balanced' });
    expect(run).toThrow(PhotoAnalysisError);
    expect(run).toThrow(expect.objectContaining({ code }));
  });
});
