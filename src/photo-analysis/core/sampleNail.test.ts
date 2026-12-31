import { hexToLab, labDistance } from './color';
import { createNailMask } from './nailMask';
import { GRID_WIDTH, sampleNail, type SampledNail } from './sampleNail';
import { ASPECT, dots, paintNails } from './testing/paintNails';
import type { Lab } from './types';

const isInside = createNailMask('square', ASPECT);

function colorAt(nail: SampledNail, x: number, y: number): Lab {
  const cell = Math.floor(y * nail.height) * nail.width + Math.floor(x * nail.width);
  return [nail.lab[cell * 3]!, nail.lab[cell * 3 + 1]!, nail.lab[cell * 3 + 2]!];
}

describe('sampleNail', () => {
  it.each([0, 0.5, -1.2, Math.PI])('straightens a nail rotated by %d radians', (rotation) => {
    const mark = { x: 0.25, y: 0.2 };
    const { image, frames } = paintNails([
      { base: '#F6CFD8', paints: [dots('#1B2A4A', [mark], 0.1)], rotation },
    ]);
    const nail = sampleNail(image, frames[0]!, isInside);

    expect(nail.width).toBe(GRID_WIDTH);
    expect(nail.height).toBe(GRID_WIDTH * ASPECT);
    expect(labDistance(colorAt(nail, mark.x, mark.y), hexToLab('#1B2A4A'))).toBeLessThan(1);
    expect(labDistance(colorAt(nail, 0.75, 0.8), hexToLab('#F6CFD8'))).toBeLessThan(1);
  });

  it('does not trust the rim, where skin bleeds in', () => {
    const { image, frames } = paintNails([{ base: '#F6CFD8' }]);
    const nail = sampleNail(image, frames[0]!, isInside);
    const middleRow = Math.floor(nail.height / 2) * nail.width;
    expect(nail.mask[middleRow]).toBe(1);
    expect(nail.trusted[middleRow]).toBe(0);
    expect(nail.trusted[middleRow + nail.width / 2]).toBe(1);
  });

  it('rejects a frame that is mostly outside the photo', () => {
    const { image, frames } = paintNails([{ base: '#F6CFD8' }]);
    const moved = { ...frames[0]!, center: { x: 1, y: 0.5 } };
    expect(() => sampleNail(image, moved, isInside)).toThrow(
      expect.objectContaining({ code: 'frame-outside-image' }),
    );
  });
});
