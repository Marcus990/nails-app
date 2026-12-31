import type { Mark } from '@/domain/types';

import { isOnNail } from '../testing/markBounds';
import { anglesAround } from './nailSpace';
import { hangingSpider, spiderWeb } from './web';

function pointsOf(marks: Mark[]) {
  return marks.flatMap((mark) => (mark.kind === 'stroke' ? mark.points : []));
}

const web = { anchor: { x: 0.5, y: 0.4 }, reach: 5, rings: [0.5, 1], width: 0.02 };

describe('spiderWeb', () => {
  it('stops every spoke and thread at the edge of the nail', () => {
    const { spokes, threads } = spiderWeb({ ...web, angles: anglesAround(8), closed: true });
    expect(pointsOf([...spokes, ...threads]).every(isOnNail)).toBe(true);
  });

  it('joins neighbouring spokes, and the last to the first only when closed', () => {
    const angles = [0, 90, 180];
    expect(spiderWeb({ ...web, angles }).threads).toHaveLength(4);
    expect(spiderWeb({ ...web, angles, closed: true }).threads).toHaveLength(6);
  });

  it('sags threads towards the anchor', () => {
    const [thread] = spiderWeb({ ...web, reach: 0.4, rings: [1], angles: [-45, 45] }).threads;
    const points = thread?.kind === 'stroke' ? thread.points : [];
    const middle = points[Math.floor(points.length / 2)];
    expect(middle?.y).toBeGreaterThan(points[0]?.y ?? 1);
  });
});

describe('hangingSpider', () => {
  it('hangs from its hook and has eight legs', () => {
    const hook = { x: 0.5, y: 1 };
    const { thread, legs } = hangingSpider(hook, { x: 0.5, y: 0.5 }, 0.3);
    expect(pointsOf([thread])[0]).toEqual(hook);
    expect(legs).toHaveLength(8);
  });
});
