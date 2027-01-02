import { offscreenSkia } from '@/nail-art/testing/drawOffscreen';
import type { DrawnNail } from '@/photo-analysis';

import { drawDrawnNail } from './drawnNail';

const size = { width: 100, height: 200 };
const colors = [
  { name: 'red', hex: '#C80000' },
  { name: 'blue', hex: '#0000C8' },
];
const square = (from: number, to: number) => [
  { x: from, y: from },
  { x: to, y: from },
  { x: to, y: to },
  { x: from, y: to },
];

async function draw(shapes: DrawnNail['shapes']) {
  const skia = await offscreenSkia();
  const image = drawDrawnNail(skia, { finger: 'ring', base: 'red', shapes }, colors, size);
  expect([image.width(), image.height()]).toEqual([size.width, size.height]);
  const pixels = image.readPixels()!;
  return (x: number, y: number) => {
    const start = (Math.round(y * size.height) * size.width + Math.round(x * size.width)) * 4;
    return pixels[start]! > pixels[start + 2]! ? 'red' : 'blue';
  };
}

describe('drawDrawnNail', () => {
  it('covers the picture with the base, up to its corners', async () => {
    const colorAt = await draw([]);
    expect([colorAt(0, 0), colorAt(0.5, 0.5), colorAt(0.99, 0.99)]).toEqual(['red', 'red', 'red']);
  });

  it('paints later shapes over earlier ones', async () => {
    const colorAt = await draw([
      { color: 'blue', mark: { kind: 'contour', loops: [square(0.1, 0.9)] } },
      { color: 'red', mark: { kind: 'dots', centers: [{ x: 0.5, y: 0.5 }], radius: 0.1 } },
    ]);
    expect([colorAt(0.05, 0.5), colorAt(0.2, 0.2), colorAt(0.5, 0.5)]).toEqual([
      'red',
      'blue',
      'red',
    ]);
  });

  it('lets a fade melt into what is below', async () => {
    const colorAt = await draw([
      { color: 'blue', mark: { kind: 'fill' }, fade: { from: 'cuticle', extent: 2 } },
    ]);
    expect([0.05, 0.4, 0.6, 0.95].map((y) => colorAt(0.5, y))).toEqual([
      'red',
      'red',
      'blue',
      'blue',
    ]);
  });

  it('leaves holes open', async () => {
    const loops = [square(0.1, 0.9), square(0.4, 0.6)];
    const colorAt = await draw([{ color: 'blue', mark: { kind: 'contour', loops } }]);
    expect([colorAt(0.2, 0.2), colorAt(0.5, 0.5)]).toEqual(['blue', 'red']);
  });
});
