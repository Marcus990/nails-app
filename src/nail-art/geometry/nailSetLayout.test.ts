import { FINGERS, NAIL_LENGTHS, type Finger } from '@/domain/types';

import { nailAspect } from './coordinates';
import { nailSetLayout } from './nailSetLayout';

const WIDTH = 320;

describe('nailSetLayout', () => {
  it.each(NAIL_LENGTHS)('fits a full %s set exactly into the width', (length) => {
    const { positions, height, gap } = nailSetLayout(FINGERS, length, WIDTH);
    const last = positions[positions.length - 1];

    expect(positions.map(({ finger }) => finger)).toEqual([...FINGERS]);
    expect(gap).toBeGreaterThan(0);
    expect(positions[0]?.x).toBeCloseTo(0);
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeCloseTo(WIDTH);
    expect(Math.min(...positions.map(({ y }) => y))).toBe(0);
    positions.forEach((nail, index) => {
      const next = positions[index + 1];
      expect(nail.height / nail.width).toBeCloseTo(nailAspect(length));
      expect(nail.y + nail.height).toBeLessThanOrEqual(height);
      if (next) expect(next.x).toBeCloseTo(nail.x + nail.width + gap);
    });
  });

  it('makes the thumb widest and the pinky narrowest', () => {
    const { positions } = nailSetLayout(FINGERS, 'medium', WIDTH);
    const widths = positions.map(({ width }) => width);
    expect(Math.max(...widths)).toBe(widths[0]);
    expect(Math.min(...widths)).toBe(widths[4]);
  });

  it('drops the cuticles gently towards both ends', () => {
    const { positions } = nailSetLayout(FINGERS, 'medium', WIDTH);
    const [thumb = 0, , middle = 0, , pinky = 0] = positions.map(({ y, height }) => y + height);
    expect(thumb).toBeGreaterThan(middle);
    expect(pinky).toBeGreaterThan(middle);
  });

  it('puts nails in finger order whatever order they arrive in', () => {
    const fingers: Finger[] = ['ring', 'thumb'];
    expect(nailSetLayout(fingers, 'short', WIDTH).positions.map(({ finger }) => finger)).toEqual([
      'thumb',
      'ring',
    ]);
  });

  it('centres a single nail without blowing it up', () => {
    const [nail] = nailSetLayout(['index'], 'medium', WIDTH).positions;
    expect((nail?.x ?? 0) + (nail?.width ?? 0) / 2).toBeCloseTo(WIDTH / 2);
    expect(nail?.width).toBeLessThan(WIDTH / 2);
  });

  it('is empty without nails', () => {
    expect(nailSetLayout([], 'medium', WIDTH)).toEqual({
      width: WIDTH,
      height: 0,
      positions: [],
      gap: 0,
    });
  });
});
