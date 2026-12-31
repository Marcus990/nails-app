import { withAlpha } from './withAlpha';

describe('withAlpha', () => {
  it.each([
    [0, '#B3122D00'],
    [0.02, '#B3122D05'],
    [1, '#B3122DFF'],
    [2, '#B3122DFF'],
    [-1, '#B3122D00'],
  ])('turns opacity %p into a two digit channel', (opacity, expected) => {
    expect(withAlpha('#B3122D', opacity)).toBe(expected);
  });
});
