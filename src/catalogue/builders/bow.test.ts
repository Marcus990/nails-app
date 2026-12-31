import { knottedBow } from './bow';

describe('knottedBow', () => {
  it('sets a small knot just above the middle of the bow', () => {
    const { ribbon, knot } = knottedBow({ x: 0.5, y: 0.5 }, 0.4);
    expect(ribbon).toEqual({ kind: 'bow', center: { x: 0.5, y: 0.5 }, radius: 0.4 });
    if (knot.kind !== 'dots') throw new Error('expected the knot to be a dot');
    expect(knot.radius).toBeLessThan(0.1);
    expect(knot.centers).toHaveLength(1);
    expect(knot.centers[0]?.x).toBe(0.5);
    expect(knot.centers[0]?.y).toBeLessThan(0.5);
  });
});
