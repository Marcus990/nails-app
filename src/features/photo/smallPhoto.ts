import type { Skia, SkImage } from '@shopify/react-native-skia';

/** Mitchell's values, which shrink a photo without jagged edges. */
const CUBIC = { b: 1 / 3, c: 1 / 3 };

/** The part of Skia that is needed, so that tests can pass in the one they draw with. */
type PhotoSkia = Pick<typeof Skia, 'Surface'>;

/** The whole photo, with its longest side at most `maxSide` pixels. Never enlarged. */
export function drawSmallPhoto(skia: PhotoSkia, photo: SkImage, maxSide: number): SkImage {
  const scale = Math.min(1, maxSide / Math.max(photo.width(), photo.height()));
  const width = Math.round(photo.width() * scale);
  const height = Math.round(photo.height() * scale);
  const surface = skia.Surface.Make(width, height);
  if (!surface) throw new Error('Could not make a smaller photo');
  const canvas = surface.getCanvas();
  canvas.scale(width / photo.width(), height / photo.height());
  canvas.drawImageCubic(photo, 0, 0, CUBIC.b, CUBIC.c);
  surface.flush();
  return surface.makeImageSnapshot();
}
