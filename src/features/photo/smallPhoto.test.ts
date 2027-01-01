import { AlphaType, ColorType } from '@shopify/react-native-skia';

import { offscreenSkia } from '@/nail-art/testing/drawOffscreen';

import { drawSmallPhoto } from './smallPhoto';

const photo = { width: 200, height: 100 };
const RED = [200, 0, 0];
const BLUE = [0, 0, 200];

/** Blue on the left, red on the right. */
function photoPixels(): Uint8Array {
  const data = new Uint8Array(photo.width * photo.height * 4).fill(255);
  for (let pixel = 0; pixel < photo.width * photo.height; pixel++)
    data.set(pixel % photo.width < photo.width / 2 ? BLUE : RED, pixel * 4);
  return data;
}

async function shrinkTo(maxSide: number) {
  const skia = await offscreenSkia();
  const image = skia.Image.MakeImage(
    { ...photo, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul },
    skia.Data.fromBytes(photoPixels()),
    photo.width * 4,
  )!;
  const small = drawSmallPhoto(skia, image, maxSide);
  const pixels = small.readPixels()!;
  const lastPixel = pixels.length - 4;
  return {
    size: [small.width(), small.height()],
    corners: [[...pixels.slice(0, 3)], [...pixels.slice(lastPixel, lastPixel + 3)]],
  };
}

describe('drawSmallPhoto', () => {
  it('shrinks the whole photo to the longest side', async () => {
    expect(await shrinkTo(50)).toEqual({ size: [50, 25], corners: [BLUE, RED] });
  });

  it('does not enlarge a photo', async () => {
    expect((await shrinkTo(1000)).size).toEqual([200, 100]);
  });
});
