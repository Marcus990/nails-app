import { patch } from './patches';

describe('patch', () => {
  it('scales the radius by each wobble value, clockwise from the tip', () => {
    const mark = patch({ x: 0.5, y: 0.5 }, 0.2, [1, 0.5, 1, 1.5]);
    const points = mark.kind === 'blob' ? mark.points : [];
    expect(points).toHaveLength(4);
    expect(points[0]?.y).toBeLessThan(0.5);
    expect(points[1]?.x).toBeCloseTo(0.6);
    expect(points[3]?.x).toBeCloseTo(0.2);
  });
});
