import { nailAspect, nailSize, toPixels } from './coordinates';

describe('nail coordinates', () => {
  it('gives longer nails a larger aspect', () => {
    expect([nailAspect('short'), nailAspect('medium'), nailAspect('long')]).toEqual([
      1.35, 1.75, 2.25,
    ]);
  });

  it('sizes a nail from its width', () => {
    expect(nailSize('medium', 100)).toEqual({ width: 100, height: 175 });
  });

  it('maps the tip to the top, the cuticle to the bottom and scales each axis', () => {
    const size = { width: 100, height: 200 };
    expect(toPixels({ x: 0, y: 0 }, size)).toEqual({ x: 0, y: 0 });
    expect(toPixels({ x: 1, y: 1 }, size)).toEqual({ x: 100, y: 200 });
    expect(toPixels({ x: 0.25, y: 0.75 }, size)).toEqual({ x: 25, y: 150 });
  });
});
