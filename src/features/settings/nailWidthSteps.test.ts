import { nextNailWidth } from './nailWidthSteps';

describe('nextNailWidth', () => {
  it.each([
    [12, 1, 12.5],
    [12, -1, 11.5],
    [12.3, 1, 12.5],
    [12.3, -1, 12],
    [22, 1, 22],
    [5, -1, 5],
  ] as const)('goes from %s in direction %s to %s', (width, direction, expected) => {
    expect(nextNailWidth(width, direction)).toBe(expected);
  });
});
