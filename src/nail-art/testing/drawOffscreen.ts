import { AlphaType, ColorType, type SkImage } from '@shopify/react-native-skia';
import {
  drawOffscreen as draw,
  getSkiaExports,
  makeOffscreenSurface,
} from '@shopify/react-native-skia/lib/commonjs/headless';
import CanvasKitInit from 'canvaskit-wasm/bin/full/canvaskit';
import type { ReactNode } from 'react';

import type { Size } from '../geometry';

// Skia's own jest setup mocks this module without the `Platform` export its headless build reads.
jest.mock('@shopify/react-native-skia/lib/commonjs/Platform', () => ({ Platform: { OS: 'web' } }));

export type Pixel = { red: number; green: number; blue: number; alpha: number };
export type Drawing = { pixelAt: (x: number, y: number) => Pixel; png: () => Uint8Array };

/**
 * Loads CanvasKit again inside the test's own realm. The copy from the jest environment rejects
 * arrays made by tests, because they are instances of a different `Array`.
 */
async function loadCanvasKit(): Promise<void> {
  Object.assign(globalThis, { CanvasKit: await CanvasKitInit({}) });
  getSkiaExports();
}

/** Skia renders with its own React renderer, which the `act` of the testing library cannot track. */
async function withoutActWarnings<T>(run: () => Promise<T>): Promise<T> {
  const flags: { IS_REACT_ACT_ENVIRONMENT?: boolean } = globalThis;
  const previous = flags.IS_REACT_ACT_ENVIRONMENT;
  flags.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    return await run();
  } finally {
    flags.IS_REACT_ACT_ENVIRONMENT = previous;
  }
}

let canvasKit: Promise<void> | undefined;

/** An image that `drawOffscreen` can draw, from RGBA pixels. */
export async function imageFromPixels(data: Uint8Array, { width, height }: Size): Promise<SkImage> {
  canvasKit ??= loadCanvasKit();
  await canvasKit;
  const { Skia } = getSkiaExports();
  const image = Skia.Image.MakeImage(
    { width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul },
    Skia.Data.fromBytes(data),
    width * 4,
  );
  if (!image) throw new Error('Could not make the image');
  return image;
}

/** The Skia that `drawOffscreen` draws with. Use it to make fonts and paragraphs for a drawing. */
export async function offscreenSkia() {
  canvasKit ??= loadCanvasKit();
  await canvasKit;
  return getSkiaExports().Skia;
}

/** Draws Skia elements with CanvasKit, so tests can check real pixels without a device. */
export async function drawOffscreen(element: ReactNode, size: Size): Promise<Drawing> {
  await offscreenSkia();
  const width = Math.ceil(size.width);
  const surface = makeOffscreenSurface(width, Math.ceil(size.height));
  const image = await withoutActWarnings(() => draw(surface, element));
  const pixels = image.readPixels();
  if (!pixels) throw new Error('Could not read the drawing');
  return {
    pixelAt: (x, y) => {
      const start = (Math.floor(y) * width + Math.floor(x)) * 4;
      const [red = 0, green = 0, blue = 0, alpha = 0] = pixels.slice(start, start + 4);
      return { red, green, blue, alpha };
    },
    png: () => image.encodeToBytes(),
  };
}
