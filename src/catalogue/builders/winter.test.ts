import type { Mark } from '@/domain/types';

import { MEDIUM_NAIL_ASPECT } from './nailSpace';
import { firTree, snowdrift, snowflake } from './winter';

function pointsOf(marks: Mark[]) {
  return marks.flatMap((mark) => (mark.kind === 'stroke' ? mark.points : []));
}

describe('snowflake', () => {
  it('stays inside its radius in every direction', () => {
    const center = { x: 0.5, y: 0.5 };
    const distances = pointsOf(snowflake(center, 0.4, 0.05)).map(({ x, y }) =>
      Math.hypot(x - center.x, (y - center.y) * MEDIUM_NAIL_ASPECT),
    );
    expect(Math.max(...distances)).toBeCloseTo(0.4);
  });

  it('has three crossing lines and two branches on each of six arms', () => {
    expect(snowflake({ x: 0.5, y: 0.5 }, 0.4, 0.05)).toHaveLength(15);
  });
});

describe('firTree', () => {
  it('widens evenly on both sides towards its base', () => {
    const base = { x: 0.5, y: 0.9 };
    const [, ...branches] = firTree(base, 0.8, 3, 0.04);
    const reaches = branches.map((branch) => (pointsOf([branch])[1]?.x ?? 0) - base.x);
    expect(reaches).toHaveLength(6);
    expect((reaches[0] ?? 0) + (reaches[1] ?? 0)).toBeCloseTo(0);
    expect(reaches[5]).toBeGreaterThan(reaches[1] ?? 0);
  });
});

describe('snowdrift', () => {
  it('covers the cuticle end from side to side', () => {
    const drift = snowdrift(0.8, 0.7, 0.9);
    const loop = drift.kind === 'contour' ? (drift.loops[0] ?? []) : [];
    expect(loop[0]).toEqual({ x: 0, y: 0.8 });
    expect(loop.slice(-2)).toEqual([
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ]);
  });
});
