import { AlphaType, ColorType } from '@shopify/react-native-skia';

import { offscreenSkia } from '@/nail-art/testing/drawOffscreen';
import type { NailFrame } from '@/photo-analysis';

import { drawNailCutout } from './nailCutout';

const photo = { width: 200, height: 100 };
const RED = [200, 0, 0];
const BLUE = [0, 0, 200];
const YELLOW = [200, 200, 0];
const GREEN = [0, 200, 0];

/** Four blocks: blue and red above, green and yellow below. */
function photoPixels(): Uint8Array {
  const data = new Uint8Array(photo.width * photo.height * 4).fill(255);
  for (let y = 0; y < photo.height; y++)
    for (let x = 0; x < photo.width; x++) {
      const [left, right] = y < photo.height / 2 ? [BLUE, RED] : [GREEN, YELLOW];
      data.set((x < photo.width / 2 ? left : right)!, (y * photo.width + x) * 4);
    }
  return data;
}

const upright: NailFrame = {
  id: 'a',
  finger: 'index',
  center: { x: 0.5, y: 0.5 },
  width: 0.2,
  aspect: 1.5,
  rotation: 0,
};
/** Lies on its side, with its tip to the right. */
const sideways: NailFrame = { ...upright, id: 'b', finger: 'ring', rotation: Math.PI / 2 };

async function drawCutout(frame: NailFrame) {
  const skia = await offscreenSkia();
  const image = skia.Image.MakeImage(
    { ...photo, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul },
    skia.Data.fromBytes(photoPixels()),
    photo.width * 4,
  )!;
  const cutout = drawNailCutout(skia, image, frame);
  const size = { width: cutout.width(), height: cutout.height() };
  const pixels = cutout.readPixels()!;
  const pixelAt = (x: number, y: number) => {
    const start = (Math.round(y * size.height) * size.width + Math.round(x * size.width)) * 4;
    return [...pixels.slice(start, start + 3)];
  };
  const quarters = [pixelAt(0.2, 0.2), pixelAt(0.8, 0.2), pixelAt(0.2, 0.8), pixelAt(0.8, 0.8)];
  return { size, pixelAt, quarters };
}

describe('drawNailCutout', () => {
  it('shows an upright nail as it is in the photo', async () => {
    const { quarters, size } = await drawCutout(upright);
    expect(quarters).toEqual([BLUE, RED, GREEN, YELLOW]);
    expect(size.height / size.width).toBeCloseTo(upright.aspect);
  });

  it('turns a nail that lies on its side tip up, and does not mirror it', async () => {
    const { quarters } = await drawCutout(sideways);
    expect(quarters).toEqual([RED, YELLOW, BLUE, GREEN]);
  });

  it('shows only what is inside the frame', async () => {
    const onRed = { ...upright, center: { x: 0.75, y: 0.2 }, width: 0.1 };
    const { pixelAt } = await drawCutout(onRed);
    for (const x of [0, 0.5, 0.99])
      for (const y of [0, 0.5, 0.99]) expect(pixelAt(x, y)).toEqual(RED);
  });
});
