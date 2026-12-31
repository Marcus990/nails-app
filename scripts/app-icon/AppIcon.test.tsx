import { drawOffscreen, type Pixel } from '@/nail-art/testing/drawOffscreen';
import { contrastRatio } from '@/theme';

import { AppIcon, CoatMark, ICON_SIZE, PALETTES } from './AppIcon';

const size = { width: ICON_SIZE, height: ICON_SIZE };
const middle = ICON_SIZE / 2;
const last = ICON_SIZE - 1;

function toHex({ red, green, blue }: Pixel): string {
  const channels = [red, green, blue].map((value) => value.toString(16).padStart(2, '0'));
  return `#${channels.join('')}`.toUpperCase();
}

describe.each(Object.entries(PALETTES))('the %s icon', (_name, palette) => {
  it('fills the square to its corners', async () => {
    const { pixelAt } = await drawOffscreen(<AppIcon {...palette} />, size);
    [pixelAt(0, 0), pixelAt(last, 0), pixelAt(0, last), pixelAt(last, last)].forEach((corner) => {
      expect(corner.alpha).toBe(255);
      expect(toHex(corner)).toBe(palette.ground);
    });
  });

  it('shows the coats in order, with the ground between them', async () => {
    const { pixelAt } = await drawOffscreen(<AppIcon {...palette} />, size);
    const down = Array.from({ length: ICON_SIZE }, (_, y) => toHex(pixelAt(middle, y)));
    const known = [palette.ground, ...palette.coats];
    // Leaves out the blended pixels on the edges.
    const colors = down.filter((color) => known.includes(color));
    const sequence = colors.filter((color, index) => color !== colors[index - 1]);
    const [bottom, second, top] = palette.coats;
    const { ground } = palette;
    expect(sequence).toEqual([ground, top, ground, second, ground, bottom, ground]);
  });

  it('keeps the top coat clear of the ground', () => {
    expect(contrastRatio(palette.coats[2], palette.ground)).toBeGreaterThan(3);
  });
});

it('leaves the launch image transparent around the mark', async () => {
  const { pixelAt } = await drawOffscreen(<CoatMark coats={PALETTES.light.coats} />, size);
  expect(pixelAt(0, 0).alpha).toBe(0);
  expect(pixelAt(middle, middle).alpha).toBe(255);
});
