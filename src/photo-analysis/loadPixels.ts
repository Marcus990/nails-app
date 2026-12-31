import { AlphaType, ColorType, Skia } from '@shopify/react-native-skia';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { PhotoAnalysisError, type PixelImage } from './core';

/** Longest side in pixels. A hand photo then has roughly 150-250 pixels across each nail. */
export const MAX_IMAGE_SIZE = 1600;
/** High enough that compression does not add visible blocks around thin lines. */
const JPEG_QUALITY = 0.95;

/** An upright copy of a photo, small enough to show and analyse. Sizes are in pixels. */
export type PreparedPhoto = { uri: string; width: number; height: number };

/** Scales the photo down if needed. This also turns it upright, by its EXIF orientation. */
async function normalizePhoto(uri: string): Promise<PreparedPhoto> {
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: MAX_IMAGE_SIZE,
    maxHeight: MAX_IMAGE_SIZE,
  });
  try {
    const image = await context.renderAsync();
    try {
      const saved = await image.saveAsync({ compress: JPEG_QUALITY, format: SaveFormat.JPEG });
      return { uri: saved.uri, width: saved.width, height: saved.height };
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

async function readPixels(uri: string): Promise<PixelImage> {
  const encoded = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(encoded);
  if (!image) throw new PhotoAnalysisError('invalid-image');
  try {
    const width = image.width();
    const height = image.height();
    const data = image.readPixels(0, 0, {
      width,
      height,
      colorType: ColorType.RGBA_8888,
      alphaType: AlphaType.Unpremul,
    });
    if (!(data instanceof Uint8Array)) throw new PhotoAnalysisError('invalid-image');
    return { width, height, data };
  } finally {
    image.dispose();
  }
}

async function reportUnreadable<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (cause) {
    if (cause instanceof PhotoAnalysisError) throw cause;
    throw new PhotoAnalysisError('invalid-image', { cause });
  }
}

/**
 * Copies a photo of any size, upright and at most `MAX_IMAGE_SIZE` on a side. Show this copy when
 * nails are marked, so that the frames match the pixels that `loadPixels` returns.
 */
export function preparePhoto(uri: string): Promise<PreparedPhoto> {
  return reportUnreadable(() => normalizePhoto(uri));
}

/** Reads a prepared photo as RGBA pixels. */
export function loadPixels(photo: PreparedPhoto): Promise<PixelImage> {
  return reportUnreadable(() => readPixels(photo.uri));
}
