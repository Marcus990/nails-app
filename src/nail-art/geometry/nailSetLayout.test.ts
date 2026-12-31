import { FINGERS, NAIL_LENGTHS, type Finger } from '@/domain/types';

import { nailAspect } from './coordinates';
import { fitNailSet, nailSetLayout } from './nailSetLayout';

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

describe('fitNailSet', () => {
  const area = { width: 900, height: 1000 };
  const handfuls = FINGERS.map((_, index) => FINGERS.slice(0, index + 1));

  it.each(
    NAIL_LENGTHS.flatMap((length) => handfuls.map((fingers) => [fingers.length, length] as const)),
  )('keeps %i %s nails inside the area without overlaps', (count, length) => {
    const { positions } = fitNailSet(FINGERS.slice(0, count), length, area);
    expect(positions).toHaveLength(count);
    positions.forEach((nail, index) => {
      expect(nail.x).toBeGreaterThanOrEqual(-0.001);
      expect(nail.y).toBeGreaterThanOrEqual(-0.001);
      expect(nail.x + nail.width).toBeLessThanOrEqual(area.width + 0.001);
      expect(nail.y + nail.height).toBeLessThanOrEqual(area.height + 0.001);
      expect(nail.height / nail.width).toBeCloseTo(nailAspect(length));
      positions.slice(index + 1).forEach((other) => {
        const besides = other.x >= nail.x + nail.width || nail.x >= other.x + other.width;
        const below = other.y >= nail.y + nail.height;
        expect(besides || below).toBe(true);
      });
    });
  });

  it('uses a second row in a tall area and one row in a wide area', () => {
    const rowsIn = (space: typeof area) => {
      const { positions } = fitNailSet(FINGERS, 'medium', space);
      const [thumb, , , , pinky] = positions;
      return (pinky?.y ?? 0) >= (thumb?.y ?? 0) + (thumb?.height ?? 0) ? 2 : 1;
    };
    expect(rowsIn(area)).toBe(2);
    expect(rowsIn({ width: 900, height: 300 })).toBe(1);
  });

  it('draws larger nails than a single row would', () => {
    const [fitted] = fitNailSet(FINGERS, 'medium', area).positions;
    const [single] = nailSetLayout(FINGERS, 'medium', area.width).positions;
    expect(fitted?.width).toBeGreaterThan((single?.width ?? 0) * 1.2);
  });

  it('is empty without nails', () => {
    expect(fitNailSet([], 'medium', area)).toEqual({ ...area, positions: [], gap: 0 });
  });
});
