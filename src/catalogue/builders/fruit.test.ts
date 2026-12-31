import type { Mark, Point } from '@/domain/types';

import { blueberries, cherryPair, strawberry } from './fruit';

const center = { x: 0.5, y: 0.5 };

function centersOf(mark: Mark): Point[] {
  return mark.kind === 'dots' ? mark.centers : [];
}

describe('cherryPair', () => {
  it('fits two fruits inside the given width', () => {
    const { fruit } = cherryPair(center, 0.6);
    const radius = fruit.kind === 'dots' ? fruit.radius : 0;
    const xs = centersOf(fruit).map(({ x }) => x);
    expect(xs).toHaveLength(2);
    expect(Math.max(...xs) - Math.min(...xs) + 2 * radius).toBeCloseTo(0.6);
  });

  it('joins both stems and the leaf at one point', () => {
    const { stems, leaf } = cherryPair(center, 0.6);
    const starts = stems.map((stem) => (stem.kind === 'stroke' ? stem.points[0] : undefined));
    const base = leaf.kind === 'leaf' ? leaf.base : undefined;
    expect(starts).toEqual([base, base]);
  });
});

describe('strawberry', () => {
  it('points at the tip and wears its leaves at the cuticle end', () => {
    const { body, cap } = strawberry(center, 0.4);
    if (body.kind !== 'blob') throw new Error('expected a blob');
    const top = body.points.reduce((highest, point) => (point.y < highest.y ? point : highest));
    expect(top.x).toBeCloseTo(center.x);
    expect(cap.every((mark) => mark.kind === 'leaf' && mark.base.y > center.y)).toBe(true);
  });
});

describe('blueberries', () => {
  it('gives every berry a crown and a highlight', () => {
    const { fruit, crowns, shine } = blueberries([
      { center, radius: 0.2 },
      { center: { x: 0.3, y: 0.3 }, radius: 0.1 },
    ]);
    expect([fruit.length, crowns.length, shine.length]).toEqual([2, 2, 2]);
    expect(crowns[0]).toMatchObject({ kind: 'star', center });
  });
});
