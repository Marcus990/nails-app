import type { Point } from '@/domain/types';
import { analyzeNails } from './index';
import { hexToLab, labDistance } from './color';
import { ASPECT, dots, horizontalStripe, paintNails, type FakeNail } from './testing/paintNails';

const RED = '#B61D4C';
const TEAL = '#3F8F84';

const paletteOf = (nails: FakeNail[], options = {}) => {
  const photo = paintNails(nails, { noise: 3, ...options });
  return analyzeNails({ ...photo, shape: 'square', detail: 'balanced' }).palette;
};

/** Whether the palette has a colour that a person would call the same as `hex`. */
const has = (palette: ReturnType<typeof paletteOf>, hex: string) =>
  palette.some(({ lab }) => labDistance(lab, hexToLab(hex)) < 15);

/** A lamp reflected down an uneven surface: it never holds steady, and fades to both sides. */
const streak = ({ x, y }: Point) =>
  (0.3 + 0.2 * Math.sin(y * 60)) * Math.exp(-(((x - 0.35) / 0.07) ** 2));

const stripes = (hex: string) => [0.2, 0.45, 0.7].map((y) => horizontalStripe(hex, y, 0.12));

describe('shine', () => {
  it.each([
    { name: 'plain teal', nail: { base: TEAL } },
    { name: 'plain red', nail: { base: RED } },
    { name: 'striped teal', nail: { base: TEAL, paints: stripes('#1C110D') } },
  ])('adds no colours to a $name nail', ({ nail }) => {
    const names = (palette: ReturnType<typeof paletteOf>) => palette.map(({ name }) => name).sort();
    expect(names(paletteOf([{ ...nail, glare: streak }]))).toEqual(names(paletteOf([nail])));
  });
});

describe('light polish is not shine', () => {
  const PINK = '#E58CA6';
  const spots = [0.2, 0.4, 0.6, 0.8].flatMap((y) => [
    { x: 0.3, y },
    { x: 0.7, y },
  ]);
  it.each([
    {
      name: 'thin pale lines',
      paints: [0.2, 0.5, 0.8].map((y) => horizontalStripe(PINK, y, 0.05)),
    },
    { name: 'small pale dots', paints: [dots(PINK, spots, 0.06)] },
    { name: 'small white dots', paints: [dots('#FAFAFA', spots, 0.05)] },
    { name: 'one large pale dot', paints: [dots(PINK, [{ x: 0.5, y: 0.5 }], 0.2)] },
  ])('keeps $name', ({ paints }) => {
    const palette = paletteOf([{ base: RED, paints }], { blurRadius: 1 });
    expect(has(palette, paints[0]?.hex ?? '')).toBe(true);
  });

  /** How much of the painted area is still found, as a share of what was painted. */
  const keptShare = (nail: FakeNail, hex: string, painted: number) =>
    paletteOf([nail], { blurRadius: 3 })
      .filter(({ lab }) => labDistance(lab, hexToLab(hex)) < 20)
      .reduce((sum, { share }) => sum + share, 0) / painted;
  const areaOf = (radius: number, count: number) => (count * Math.PI * radius ** 2) / ASPECT;

  it.each([1, 2, 3])('keeps %i soft white dots in a slightly blurry photo', (count) => {
    const centers = [0.25, 0.5, 0.75].slice(0, count).map((y) => ({ x: 0.5, y }));
    const nail = { base: RED, paints: [dots('#FAFAFA', centers, 0.12)] };
    expect(keptShare(nail, '#FAFAFA', areaOf(0.12, count))).toBeGreaterThan(0.7);
  });

  it('keeps white eyes with a coloured middle', () => {
    const eyes = [0.28, 0.72].map((x) => ({ x, y: 0.6 }));
    const nail = {
      base: '#14110C',
      paints: [dots('#F4FCFB', eyes, 0.16), dots('#E91E16', eyes, 0.07)],
    };
    const ring = areaOf(0.16, 2) - areaOf(0.07, 2);
    expect(keptShare(nail, '#F4FCFB', ring)).toBeGreaterThan(0.6);
  });
});
