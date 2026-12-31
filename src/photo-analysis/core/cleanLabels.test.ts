import { cleanLabels, dropRareColors } from './cleanLabels';
import { hexToLab } from './color';
import { DETAIL_SETTINGS } from './detailSettings';

const WIDTH = 40;
const HEIGHT = 40;
const [RED, WHITE, PINK, NAVY] = [0, 1, 2, 3] as const;
const palette = ['#B3122D', '#FAFAFA', '#DD8896', '#1B2A4A'].map(hexToLab);

const draw = (labelAt: (x: number, y: number) => number) =>
  Uint8Array.from({ length: WIDTH * HEIGHT }, (_, cell) =>
    labelAt(cell % WIDTH, Math.floor(cell / WIDTH)),
  );
const clean = (labels: Uint8Array) =>
  cleanLabels(labels, WIDTH, labels.length, palette, DETAIL_SETTINGS.balanced);

describe('cleanLabels', () => {
  it('removes single noisy cells', () => {
    const noisy = draw((x, y) => (x % 7 === 3 && y % 5 === 2 ? WHITE : RED));
    expect(new Set(clean(noisy))).toEqual(new Set([RED]));
  });

  it('removes the pink the camera mixes between white and red', () => {
    const blended = draw((_, y) => (y < 10 ? WHITE : y < 12 ? PINK : RED));
    expect(new Set(clean(blended))).toEqual(new Set([RED, WHITE]));
  });

  it('keeps a thin line in a colour of its own', () => {
    const outlined = draw((_, y) => (y < 10 ? WHITE : y < 13 ? NAVY : RED));
    expect(clean(outlined)).toEqual(outlined);
  });
});

it('still finds a colour on a nail made only of specks', () => {
  const glitter = draw((x, y) => ((x >> 1) + (y >> 1)) % 4);
  const cleaned = cleanLabels(glitter, WIDTH, 1e6, palette, DETAIL_SETTINGS.balanced);
  expect(new Set(cleaned).size).toBe(1);
  expect(palette[cleaned[0]!]).toBeDefined();
});

describe('dropRareColors', () => {
  it('keeps a colour that is common on just one nail', () => {
    const rareHere = draw((x, y) => (x < 3 && y < 3 ? NAVY : RED));
    const commonHere = draw((x) => (x < 20 ? NAVY : RED));
    const nail = (labels: Uint8Array) => ({ labels, width: WIDTH, area: labels.length });

    expect(dropRareColors([nail(rareHere)], 0.05)[0]).not.toContain(NAVY);
    expect(dropRareColors([nail(rareHere), nail(commonHere)], 0.05)[0]).toContain(NAVY);
  });
});
