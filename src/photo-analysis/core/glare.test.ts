import { distrustGlare } from './glare';
import { createNailMask } from './nailMask';
import { sampleNail } from './sampleNail';
import { ASPECT, dots, paintNails, type FakeNail } from './testing/paintNails';

const spot = { x: 0.35, y: 0.4 };

function trustAt(nail: FakeNail, { x, y } = spot): number | undefined {
  const { image, frames } = paintNails([nail]);
  const sampled = distrustGlare(sampleNail(image, frames[0]!, createNailMask('square', ASPECT)));
  return sampled.trusted[
    Math.floor(y * sampled.height) * sampled.width + Math.floor(x * sampled.width)
  ];
}

const softSpot = (point: { x: number; y: number }) =>
  Math.min(1, 1.3 * Math.exp(-((point.x - spot.x) ** 2 + (point.y - spot.y) ** 2) / 0.003));

describe('distrustGlare', () => {
  it.each(['#B3122D', '#1B2A4A', '#F3C6CF'])('ignores a soft reflection on %s', (base) => {
    expect(trustAt({ base, glare: softSpot })).toBe(0);
    expect(trustAt({ base, glare: softSpot }, { x: 0.8, y: 0.8 })).toBe(1);
  });

  it('keeps a painted white dot', () => {
    expect(trustAt({ base: '#B3122D', paints: [dots('#FFFFFF', [spot], 0.08)] })).toBe(1);
  });

  it('keeps white polish', () => {
    expect(trustAt({ base: '#FAFAFA' })).toBe(1);
  });
});
