import { circle, mirrorToContour, placeContour, polygon, rectangle, toSvgPath } from './contour';
import { bounds, pathPoints } from './testing/pathPoints';

describe('toSvgPath', () => {
  it('closes every contour', () => {
    expect(toSvgPath([rectangle(1, 2, 3, 4), rectangle(0, 0, 1, 1)])).toBe(
      'M1 2L4 2L4 6L1 6ZM0 0L1 0L1 1L0 1Z',
    );
  });

  it('rounds long decimals and never prints negative zero', () => {
    expect(toSvgPath([rectangle(-0.0001, 1 / 3, 1, 1)])).toBe('M0 0.333L1 0.333L1 1.333L0 1.333Z');
  });
});

describe('placeContour', () => {
  it('scales, turns clockwise, then moves', () => {
    const line = polygon([
      { x: 0, y: 0 },
      { x: 0, y: -1 },
    ]);
    const placed = line && placeContour(line, { center: { x: 5, y: 5 }, scale: 2, rotation: 90 });
    expect(placed && toSvgPath([placed])).toBe('M5 5L7 5Z');
  });
});

describe('polygon', () => {
  it('is undefined without points', () => {
    expect(polygon([])).toBeUndefined();
  });
});

describe('circle', () => {
  it('spans its radius on every side', () => {
    const box = bounds(pathPoints(toSvgPath([circle({ x: 10, y: 20 }, 5)])));
    expect(box).toEqual({ left: 5, right: 15, top: 15, bottom: 25 });
  });
});

describe('mirrorToContour', () => {
  it('reflects the right half back to the top', () => {
    const contour = mirrorToContour({
      start: { x: 0, y: 0 },
      segments: [
        { to: { x: 1, y: 1 } },
        {
          via: [
            { x: 2, y: 2 },
            { x: 1, y: 3 },
          ],
          to: { x: 0, y: 3 },
        },
      ],
    });
    expect(toSvgPath([contour])).toBe('M0 0L1 1C2 2 1 3 0 3C-1 3 -2 2 -1 1L0 0Z');
  });
});
