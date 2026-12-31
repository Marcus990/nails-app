import { flowerField, leafBehind, leafFan } from './flowers';

const bloom = { center: { x: 0.5, y: 0.5 }, radius: 0.2 };

describe('flowers', () => {
  it('pairs every bloom with a smaller centre', () => {
    const { petals, centers } = flowerField([bloom], 5);
    expect(petals).toEqual([{ kind: 'flower', ...bloom, petals: 5 }]);
    expect(centers).toEqual([{ kind: 'dots', centers: [bloom.center], radius: 0.06 }]);
  });

  it('fans leaves evenly around the direction of the tip', () => {
    const angles = leafFan({ x: 0.5, y: 1 }, 0.3, 3, 100).map((mark) =>
      mark.kind === 'leaf' ? mark.angle : undefined,
    );
    expect(angles).toEqual([-50, 0, 50]);
  });

  it('points a single leaf straight at the tip', () => {
    expect(leafFan({ x: 0.5, y: 1 }, 0.3, 1, 100)).toEqual([
      { kind: 'leaf', base: { x: 0.5, y: 1 }, length: 0.3, angle: 0 },
    ]);
  });

  it('starts a leaf under the bloom and ends it outside', () => {
    const mark = leafBehind(bloom, 90);
    if (mark.kind !== 'leaf') throw new Error('expected a leaf');
    expect(mark.base.x - bloom.center.x).toBeLessThan(bloom.radius);
    expect(mark.base.x + mark.length - bloom.center.x).toBeGreaterThan(bloom.radius);
  });
});
