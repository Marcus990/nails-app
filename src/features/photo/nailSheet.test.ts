import { AlphaType, ColorType } from '@shopify/react-native-skia';

import { offscreenSkia } from '@/nail-art/testing/drawOffscreen';
import type { NailFrame } from '@/photo-analysis';

import { drawNailSheet, nailSheetSize } from './nailSheet';

// Typed by hand, as the app itself is compiled without the types of Node.
const { readFileSync } = jest.requireActual<{ readFileSync: (path: string) => Uint8Array }>('fs');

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

async function drawSheet(frames: NailFrame[]) {
  const skia = await offscreenSkia();
  const image = skia.Image.MakeImage(
    { ...photo, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul },
    skia.Data.fromBytes(photoPixels()),
    photo.width * 4,
  )!;
  const bytes = new Uint8Array(readFileSync('assets/fonts/Figtree-SemiBold.ttf'));
  const typeface = skia.Typeface.MakeFreeTypeFaceFromData(skia.Data.fromBytes(bytes))!;
  const sheet = drawNailSheet(skia, { photo: image, frames, typeface });
  const pixels = sheet.readPixels()!;
  const pixelAt = (x: number, y: number) => {
    const start = (Math.round(y) * sheet.width() + Math.round(x)) * 4;
    return [...pixels.slice(start, start + 3)];
  };
  return { sheet, pixelAt };
}

describe('drawNailSheet', () => {
  it('puts the nails side by side, upright and not mirrored', async () => {
    const { sheet, pixelAt } = await drawSheet([upright, sideways]);
    expect({ width: sheet.width(), height: sheet.height() }).toEqual(
      nailSheetSize([upright, sideways]),
    );
    const cell = sheet.width() / 2;
    const corners = (left: number) =>
      [
        [100, 100],
        [250, 100],
        [100, 400],
        [250, 400],
      ].map(([x, y]) => pixelAt(left + x!, y!));
    expect(corners(0)).toEqual([BLUE, RED, GREEN, YELLOW]);
    // Turned back by a quarter, so the right of the photo is up.
    expect(corners(cell)).toEqual([RED, YELLOW, BLUE, GREEN]);
  });

  it('shows nothing of the photo beside the nails', async () => {
    const { sheet, pixelAt } = await drawSheet([upright]);
    const isGrey = ([red, green, blue]: number[]) => red === green && green === blue;
    for (let y = 0; y < sheet.height(); y += 3)
      for (const x of [3, 20, 33, sheet.width() - 15, sheet.width() - 3])
        expect(isGrey(pixelAt(x, y))).toBe(true);
  });

  it('makes room for the longest nail', () => {
    const long = { ...sideways, aspect: 2 };
    expect(nailSheetSize([upright, long]).height).toBe(nailSheetSize([long]).height);
  });
});
