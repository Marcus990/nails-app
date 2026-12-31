import { anglesAround, MEDIUM_NAIL_ASPECT, offset, polar } from './nailSpace';

const center = { x: 0.5, y: 0.5 };

describe('nail space helpers', () => {
  it('scales vertical distances by the nail aspect', () => {
    const moved = offset(center, 0.1, 0.1);
    expect(moved.x).toBeCloseTo(0.6);
    expect((moved.y - center.y) * MEDIUM_NAIL_ASPECT).toBeCloseTo(0.1);
  });

  it('measures angles clockwise from the tip', () => {
    expect(polar(center, 0, 0.2).y).toBeLessThan(center.y);
    expect(polar(center, 90, 0.2).x).toBeCloseTo(0.7);
    expect(polar(center, 180, 0.2).y).toBeGreaterThan(center.y);
  });

  it('spreads angles evenly', () => {
    expect(anglesAround(4)).toEqual([0, 90, 180, 270]);
    expect(anglesAround(2, 45)).toEqual([45, 225]);
    expect(anglesAround(0)).toEqual([]);
  });
});
