import type { Skia, SkImage } from '@shopify/react-native-skia';

import type { NailFrame } from '@/photo-analysis';

/** Pixels across: enough for thin lines, without sending more than a model can use. */
const CUTOUT_WIDTH = 300;
/** Mitchell's values, which keep enlarged photos free of blocks and halos. */
const CUBIC = { b: 1 / 3, c: 1 / 3 };

/** The parts of Skia that are needed, so that tests can pass in the one they draw with. */
type CutoutSkia = Pick<typeof Skia, 'Color' | 'Surface'>;

/** Cuts a framed nail out of a photo, tip up. It fills the picture, so nothing else is on it. */
export function drawNailCutout(skia: CutoutSkia, photo: SkImage, frame: NailFrame): SkImage {
  const height = Math.round(CUTOUT_WIDTH * frame.aspect);
  const surface = skia.Surface.Make(CUTOUT_WIDTH, height);
  if (!surface) throw new Error('Could not make the picture of a nail');
  const scale = CUTOUT_WIDTH / (frame.width * photo.width());
  const { x, y } = frame.center;
  const canvas = surface.getCanvas();
  canvas.clear(skia.Color('white'));
  canvas.translate(CUTOUT_WIDTH / 2, height / 2);
  canvas.rotate((-frame.rotation * 180) / Math.PI, 0, 0);
  canvas.scale(scale, scale);
  canvas.drawImageCubic(photo, -x * photo.width(), -y * photo.height(), CUBIC.b, CUBIC.c);
  surface.flush();
  return surface.makeImageSnapshot();
}
