import { curvePoints, line } from './strokes';

describe('strokes', () => {
  it('draws a straight line between two points', () => {
    const from = { x: 0, y: 0 };
    const to = { x: 1, y: 1 };
    expect(line(from, to, 0.1)).toEqual({ kind: 'stroke', points: [from, to], width: 0.1 });
  });

  it('keeps the ends of a curve and bends halfway towards the control point', () => {
    const points = curvePoints({ x: 0, y: 0 }, { x: 0.5, y: 1 }, { x: 1, y: 0 });
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[points.length - 1]).toEqual({ x: 1, y: 0 });
    expect(Math.max(...points.map(({ y }) => y))).toBeCloseTo(0.5);
  });
});
