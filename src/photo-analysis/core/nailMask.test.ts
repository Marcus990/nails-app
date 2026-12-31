import { NAIL_ASPECT, NAIL_LENGTHS, NAIL_SHAPES, type Point } from '@/domain/types';
import { nailOutlinePath } from '@/nail-art/geometry';
import { pathPoints } from '@/nail-art/geometry/testing/pathPoints';
import { createNailMask } from './nailMask';

describe.each(NAIL_SHAPES)('%s mask', (shape) => {
  const isInside = createNailMask(shape, 1.5);

  it('covers the middle and leaves out points beyond the nail', () => {
    expect(isInside({ x: 0.5, y: 0.5 })).toBe(true);
    expect(isInside({ x: 0.5, y: 1.01 })).toBe(false);
    expect(isInside({ x: -0.01, y: 0.7 })).toBe(false);
  });

  it('is symmetrical and has a curved cuticle', () => {
    expect(isInside({ x: 0.02, y: 0.99 })).toBe(false);
    expect(isInside({ x: 0.98, y: 0.99 })).toBe(false);
    expect(isInside({ x: 0.5, y: 0.99 })).toBe(true);
  });
});

it('narrows pointed tips more than square ones', () => {
  const corner = { x: 0.2, y: 0.03 };
  expect(createNailMask('square', 1.5)(corner)).toBe(true);
  expect(createNailMask('stiletto', 1.5)(corner)).toBe(false);
});

/** Even-odd test along a horizontal line. */
function isInPolygon(polygon: Point[], { x, y }: Point): boolean {
  return polygon.reduce((inside, a, index) => {
    const b = polygon[(index + 1) % polygon.length]!;
    if (a.y > y === b.y > y) return inside;
    return x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x) ? !inside : inside;
  }, false);
}

describe.each(NAIL_SHAPES)('%s mask compared with the drawn outline', (shape) => {
  it.each(NAIL_LENGTHS)('covers the same area at %s length', (length) => {
    const aspect = NAIL_ASPECT[length];
    const outline = pathPoints(nailOutlinePath(shape, { width: 1, height: aspect }));
    const isInside = createNailMask(shape, aspect);
    let shared = 0;
    let either = 0;
    for (let x = 0.01; x < 1; x += 0.02) {
      for (let y = 0.01; y < 1; y += 0.02) {
        const [masked, drawn] = [isInside({ x, y }), isInPolygon(outline, { x, y: y * aspect })];
        if (masked && drawn) shared++;
        if (masked || drawn) either++;
      }
    }
    expect(shared / either).toBeGreaterThan(0.94);
  });
});
