import { hexToLab, labDistance } from './color';
import { DETAIL_SETTINGS } from './detailSettings';
import { createNailMask } from './nailMask';
import { findPalette } from './palette';
import { sampleNail } from './sampleNail';
import {
  ASPECT,
  dots,
  frenchTip,
  horizontalStripe,
  paintNails,
  type FakeNail,
  type PhotoOptions,
} from './testing/paintNails';
import { DETAILS, type Detail, type Lab } from './types';

function paletteOf(
  nails: FakeNail[],
  { detail = 'balanced', ...options }: PhotoOptions & { detail?: Detail } = {},
): Lab[] {
  const { image, frames } = paintNails(nails, options);
  const isInside = createNailMask('square', ASPECT);
  return findPalette(
    frames.map((frame) => sampleNail(image, frame, isInside)),
    DETAIL_SETTINGS[detail],
  );
}

/** Lab distance from an expected colour to the closest one found. */
const missBy = (palette: Lab[], hex: string) =>
  Math.min(...palette.map((lab) => labDistance(lab, hexToLab(hex))));

describe('findPalette', () => {
  it('finds one colour on a plain noisy nail', () => {
    const palette = paletteOf([{ base: '#B3122D' }], { noise: 14 });
    expect(palette).toHaveLength(1);
    expect(missBy(palette, '#B3122D')).toBeLessThan(3);
  });

  it('separates a white tip from a milky pink base', () => {
    const palette = paletteOf([{ base: '#F3D9D4', paints: [frenchTip('#FAFAFA', 0.3)] }], {
      noise: 6,
    });
    expect(missBy(palette, '#F3D9D4')).toBeLessThan(3);
    expect(missBy(palette, '#FAFAFA')).toBeLessThan(3);
  });

  it.each(['#B3122D', '#F3C6CF', '#2F6B4F'])('does not split %s along a shadow', (base) => {
    const light = ({ x }: { x: number }) => 1 - 0.45 * x;
    expect(paletteOf([{ base, light }], { noise: 4 })).toHaveLength(1);
  });

  it.each(DETAILS)('does not split shaded white between dark lines at %s detail', (detail) => {
    const nail = {
      base: '#FAFAFA',
      paints: [0.3, 0.5, 0.7].map((y) => horizontalStripe('#1B2A4A', y, 0.06)),
      light: ({ x }: { x: number }) => 1 - 0.5 * Math.abs(x - 0.5),
    };
    const light = paletteOf([nail], { detail, noise: 6 }).filter(([lightness]) => lightness > 80);
    expect(light).toHaveLength(1);
  });

  it('shares one polish between nails that are lit differently', () => {
    const nails = [1, 0.9, 0.8].map((level) => ({ base: '#C2566B', light: () => level }));
    expect(paletteOf(nails)).toHaveLength(1);
  });

  it('keeps navy and blue nails apart when shine makes a little of the navy look blue', () => {
    const shine = ({ x, y }: { x: number; y: number }) =>
      0.2 * Math.exp(-(((x - 0.3) / 0.12) ** 2) - ((y - 0.3) / 0.2) ** 2);
    const palette = paletteOf([{ base: '#3A4C8F', glare: shine }, { base: '#5170A5' }], {
      noise: 6,
    });
    expect(missBy(palette, '#3A4C8F')).toBeLessThan(5);
    expect(missBy(palette, '#5170A5')).toBeLessThan(5);
  });

  it('keeps more colours at higher detail', () => {
    const nail = { base: '#F3C6CF', paints: [dots('#F3B4C4', [{ x: 0.5, y: 0.5 }], 0.2)] };
    expect(paletteOf([nail], { detail: 'simple' })).toHaveLength(1);
    expect(paletteOf([nail], { detail: 'detailed' }).length).toBeGreaterThan(1);
  });
});
