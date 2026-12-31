import type { Point } from '@/domain/types';
import { analyzeNails } from './analyzeNails';
import { distrustBlur } from './blur';
import { hexToLab, labDistance } from './color';
import { createNailMask } from './nailMask';
import { sampleNail } from './sampleNail';
import {
  ASPECT,
  dots,
  horizontalStripe,
  paintNails,
  type FakeNail,
  type PhotoOptions,
} from './testing/paintNails';

const RED = '#B61D4C';
const BLACK = '#17101A';
const SEEDS: Point[] = [0.2, 0.4, 0.6, 0.8].flatMap((y) => [
  { x: 0.3, y },
  { x: 0.7, y },
]);

function sample(nail: FakeNail, options: PhotoOptions) {
  const { image, frames } = paintNails([nail], options);
  return frames.map((frame) => sampleNail(image, frame, createNailMask('square', ASPECT)))[0]!;
}

const countTrusted = ({ trusted }: { trusted: Uint8Array }) =>
  trusted.reduce((sum, value) => sum + value, 0);

describe('distrustBlur', () => {
  it('trusts all of a plain nail in shadow', () => {
    const nail = sample({ base: RED, light: ({ x }) => 1 - 0.45 * x }, { noise: 4 });
    expect(countTrusted(distrustBlur(nail))).toBe(countTrusted(nail));
  });

  it('stops trusting the soft edge of a stripe, but not the stripe', () => {
    const stripe = { base: RED, paints: [horizontalStripe(BLACK, 0.5, 0.2)] };
    const nail = sample(stripe, { nailWidth: 96, blurRadius: 2 });
    const { trusted, width, height } = distrustBlur(nail);
    const isTrusted = (y: number) => trusted[Math.floor(y * height) * width + width / 2] === 1;
    const edge = 0.5 - 0.1 / ASPECT;
    expect([isTrusted(0.5), isTrusted(edge), isTrusted(0.2)]).toEqual([true, false, true]);
  });
});

describe('small dark dots in a soft, shaded photo', () => {
  it.each([
    { base: '#C07FA0', radius: 0.05, nailWidth: 100, blurRadius: 2 },
    { base: '#8E6B8A', radius: 0.08, nailWidth: 100, blurRadius: 4 },
    { base: RED, radius: 0.05, nailWidth: 60, blurRadius: 2 },
  ])('are kept on $base', ({ base, radius, ...options }) => {
    const nail = {
      base,
      paints: [dots(BLACK, SEEDS, radius)],
      light: ({ x }: Point) => 1 - 0.5 * x,
    };
    const photo = paintNails([nail], { ...options, noise: 4 });
    const { palette } = analyzeNails({ ...photo, shape: 'square', detail: 'balanced' });
    const misses = palette.map(({ lab }) => labDistance(lab, hexToLab(BLACK)));
    expect(Math.min(...misses)).toBeLessThan(20);
  });
});
