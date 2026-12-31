import type { Mark } from '@/domain/types';

import { clock, firework } from './celebration';

const center = { x: 0.5, y: 0.5 };

function endOf(mark: Mark | undefined) {
  return mark?.kind === 'stroke' ? mark.points[mark.points.length - 1] : undefined;
}

describe('firework', () => {
  it('puts a spark beyond every second ray', () => {
    const { rays, sparks } = firework(center, 0.4, 12, 0.03);
    expect(rays).toHaveLength(12);
    expect(sparks.kind === 'dots' && sparks.centers).toHaveLength(6);
  });
});

describe('clock', () => {
  it('has twelve ticks and a rim around the face', () => {
    const { ticks, rim, face } = clock(center, 0.4, 5);
    expect(ticks).toHaveLength(12);
    expect(rim.kind === 'dots' && face.kind === 'dots' && rim.radius > face.radius).toBe(true);
  });

  it('points both hands at twelve at midnight', () => {
    const { hands } = clock(center, 0.4, 0);
    expect(endOf(hands[0])?.x).toBeCloseTo(center.x);
    expect(endOf(hands[1])?.x).toBeCloseTo(center.x);
  });

  it('turns the long hand back further than the short one before midnight', () => {
    const { hands } = clock(center, 0.4, 5);
    const hour = endOf(hands[0])?.x ?? 1;
    const minute = endOf(hands[1])?.x ?? 1;
    expect(hour).toBeLessThan(center.x);
    expect(minute).toBeLessThan(hour);
  });
});
