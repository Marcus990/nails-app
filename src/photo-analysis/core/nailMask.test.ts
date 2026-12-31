import { NAIL_SHAPES } from '@/domain/types';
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
