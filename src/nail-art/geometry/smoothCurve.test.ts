import { smoothContour, smoothPath, withoutRepeats } from './smoothCurve';

const corner = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
];

describe('withoutRepeats', () => {
  it('drops only consecutive repeats', () => {
    const [a, b] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];
    expect(withoutRepeats([a, a, b, a])).toEqual([a, b, a]);
  });
});

describe('smoothPath', () => {
  it('passes through every point', () => {
    const path = smoothPath(corner);
    expect([path?.start, ...(path?.segments.map(({ to }) => to) ?? [])]).toEqual(corner);
  });

  it('passes smoothly through a middle point', () => {
    const [before, after] = smoothPath(corner)?.segments ?? [];
    const incoming = before?.via?.[1];
    const outgoing = after?.via?.[0];
    // Equally spaced neighbours: both controls lie on one line through the point (1, 0).
    expect((incoming?.x ?? 0) - 1).toBeCloseTo(-((outgoing?.x ?? 0) - 1));
    expect(incoming?.y).toBeCloseTo(-(outgoing?.y ?? 0));
  });

  it.each([[[]], [[{ x: 1, y: 1 }]], [[corner[0]!, corner[0]!]]])(
    'needs two distinct points: %j',
    (points) => {
      expect(smoothPath(points)).toBeUndefined();
    },
  );
});

describe('smoothContour', () => {
  it('returns to its start through every point', () => {
    const contour = smoothContour(corner);
    expect(contour?.segments.map(({ to }) => to)).toEqual([corner[1], corner[2], corner[0]]);
  });

  it('treats a repeated closing point as the same loop', () => {
    expect(smoothContour([...corner, corner[0]!])).toEqual(smoothContour(corner));
  });

  it('needs three distinct points', () => {
    expect(smoothContour(corner.slice(0, 2))).toBeUndefined();
    expect(smoothContour([])).toBeUndefined();
  });
});
