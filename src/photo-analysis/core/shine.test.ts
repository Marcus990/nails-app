import type { Point } from '@/domain/types';
import { analyzeNails } from './index';
import { hexToLab, labDistance } from './color';
import { dots, horizontalStripe, paintNails, type FakeNail } from './testing/paintNails';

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
});
