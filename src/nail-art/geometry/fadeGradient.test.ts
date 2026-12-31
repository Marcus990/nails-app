import { fadeGradient } from './fadeGradient';

const size = { width: 100, height: 200 };

describe('fadeGradient', () => {
  it('runs from the tip or the cuticle over the extent in nail widths', () => {
    expect(fadeGradient({ from: 'tip', extent: 0.5 }, size).area).toEqual({
      kind: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 50 },
    });
    expect(fadeGradient({ from: 'cuticle', extent: 0.5 }, size).area).toEqual({
      kind: 'linear',
      start: { x: 0, y: 200 },
      end: { x: 0, y: 150 },
    });
  });

  it('spreads outwards from the centre', () => {
    expect(fadeGradient({ from: 'center', extent: 0.4 }, size).area).toEqual({
      kind: 'radial',
      center: { x: 50, y: 100 },
      radius: 40,
    });
  });

  it('starts full, ends clear and never gets stronger on the way', () => {
    const { stops } = fadeGradient({ from: 'tip', extent: 1 }, size);
    const opacities = stops.map(({ opacity }) => opacity);
    expect(opacities[0]).toBe(1);
    expect(opacities[opacities.length - 1]).toBe(0);
    expect(opacities).toEqual([...opacities].sort((a, b) => b - a));
  });

  it('keeps a usable gradient for a zero extent', () => {
    const { area } = fadeGradient({ from: 'center', extent: 0 }, size);
    expect(area.kind === 'radial' && area.radius).toBeGreaterThan(0);
  });
});
