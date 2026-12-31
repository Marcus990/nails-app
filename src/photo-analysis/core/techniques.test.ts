import { measureShape } from './shapeFeatures';
import { chooseTechnique } from './techniques';

const WIDTH = 96;
const HEIGHT = 144;
const mask = new Uint8Array(WIDTH * HEIGHT).fill(1);

type Covers = (x: number, y: number) => boolean;

/** Coordinates are in nail widths. */
const techniqueFor = (covers: Covers) =>
  chooseTechnique(
    measureShape(
      mask.map((_, cell) =>
        covers(((cell % WIDTH) + 0.5) / WIDTH, (Math.floor(cell / WIDTH) + 0.5) / WIDTH) ? 1 : 0,
      ),
      mask,
      WIDTH,
    ),
  );

const circle =
  (centerX: number, centerY: number, radius: number): Covers =>
  (x, y) =>
    Math.hypot(x - centerX, y - centerY) <= radius;

describe('chooseTechnique', () => {
  it.each<[string, string, Covers]>([
    ['straight tip', 'french-tip', (_, y) => y < 0.3],
    ['smile tip', 'french-tip', (x, y) => y < 0.25 + (x - 0.5) ** 2],
    ['V tip', 'french-tip', (x, y) => y < 0.9 * Math.abs(x - 0.5) + 0.1],
    ['one dot', 'dots', circle(0.5, 0.7, 0.08)],
    ['many dots', 'dots', (x, y) => Math.hypot((x % 0.25) - 0.12, (y % 0.25) - 0.12) < 0.05],
    ['stripe across', 'lines', (_, y) => Math.abs(y - 0.8) < 0.04],
    ['wavy line', 'lines', (x, y) => Math.abs(y - 0.8 - 0.2 * Math.sin(8 * x)) < 0.03],
    ['ring', 'lines', (x, y) => Math.abs(Math.hypot(x - 0.5, y - 0.7) - 0.25) < 0.03],
    ['lower half', 'large-area', (_, y) => y > 0.75],
    ['big circle', 'large-area', circle(0.5, 0.7, 0.35)],
    ['diagonal line', 'lines', (x, y) => Math.abs(y - x - 0.2) < 0.04],
    [
      'flower',
      'details',
      (x, y) =>
        Math.hypot(x - 0.5, y - 0.7) < 0.2 + 0.1 * Math.cos(5 * Math.atan2(y - 0.7, x - 0.5)),
    ],
    ['small triangle', 'details', (x, y) => y > 0.6 && y < 0.8 && Math.abs(x - 0.5) < y - 0.6],
  ])('recognises a %s as %s', (_name, technique, covers) => {
    expect(techniqueFor(covers)).toBe(technique);
  });
});
