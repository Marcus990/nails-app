import type { Point } from '@/domain/types';
import { hexToLab, labDistance } from './color';
import { analyzeNails, type PhotoAnalysis } from './index';
import { dots, frenchTip, horizontalStripe, paintNails, type FakeNail } from './testing/paintNails';

const RED = '#B61D4C';
const NAVY = '#1B2A4A';
/** The colour that `paintNails` draws around a nail. */
const SKIN = '#D9A58B';

/** Analyses a drawn nail with an outline that is `scale` times the right size. */
function analyze(nail: FakeNail, scale: number): PhotoAnalysis {
  const { image, frames } = paintNails([nail], { noise: 3, blurRadius: 1 });
  return analyzeNails({
    image,
    frames: frames.map((frame) => ({ ...frame, width: frame.width * scale })),
    shape: 'square',
    detail: 'balanced',
  });
}

/** Share of the nail in a colour that a person would call the same as `hex`. */
const shareOf = ({ palette }: PhotoAnalysis, hex: string) =>
  palette
    .filter(({ lab }) => labDistance(lab, hexToLab(hex)) < 15)
    .reduce((sum, { share }) => sum + share, 0);

const SPOTS = [0.25, 0.5, 0.75].flatMap((y) => [
  { x: 0.3, y },
  { x: 0.7, y },
]);

describe('skin inside a loose outline', () => {
  it.each([
    { name: 'plain', nail: { base: RED } },
    { name: 'dotted', nail: { base: RED, paints: [dots(NAVY, SPOTS, 0.08)] } },
    {
      name: 'striped',
      nail: { base: RED, paints: SPOTS.map(({ y }) => horizontalStripe(NAVY, y, 0.15)) },
    },
  ])('is not a colour of a $name nail', ({ nail }) => {
    const analysis = analyze(nail, 1.12);
    expect(shareOf(analysis, SKIN)).toBe(0);
    expect(analysis.palette).toHaveLength(analyze(nail, 1).palette.length);
  });

  it('is recognised in the shade beside the nail', () => {
    const light = ({ x }: Point) => 1 - 0.3 * x;
    expect(shareOf(analyze({ base: RED, light }, 1.12), SKIN)).toBe(0);
  });

  it('leaves the size of small shapes near the edge alone', () => {
    const atEdge = [0.3, 0.6].map((y) => ({ x: 0.1, y }));
    const nail = { base: RED, paints: [dots(NAVY, atEdge, 0.07)] };
    const loose = shareOf(analyze(nail, 1.12), NAVY);
    expect(loose).toBeGreaterThan(0.01);
    expect(loose).toBeLessThan(shareOf(analyze(nail, 1), NAVY) * 1.3);
  });
});

describe('polish at the edge', () => {
  it.each([
    { name: 'a French tip', paint: frenchTip('#FAFAFA', 0.25) },
    { name: 'a dark patch', paint: dots('#17101A', [{ x: 0, y: 0.6 }], 0.3) },
    { name: 'a patch a little darker than skin', paint: dots('#A86B4C', [{ x: 1, y: 0.5 }], 0.35) },
  ])('is kept: $name', ({ paint }) => {
    expect(shareOf(analyze({ base: RED, paints: [paint] }, 1), paint.hex)).toBeGreaterThan(0.05);
  });

  it('is kept when the whole nail is nude', () => {
    const analysis = analyze({ base: SKIN, paints: [dots(NAVY, SPOTS, 0.08)] }, 1);
    expect(shareOf(analysis, SKIN)).toBeGreaterThan(0.7);
  });

  it('is kept when the outline is too tight', () => {
    const nail = { base: RED, paints: [dots(NAVY, [{ x: 0.15, y: 0.5 }], 0.12)] };
    expect(shareOf(analyze(nail, 0.9), NAVY)).toBeGreaterThan(0.02);
  });
});
