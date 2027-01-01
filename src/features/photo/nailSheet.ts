import type { SkCanvas, Skia, SkImage, SkTypeface } from '@shopify/react-native-skia';

import { fingerNames } from '@/domain/fingers';
import type { Size } from '@/nail-art';
import type { NailFrame } from '@/photo-analysis';

/** Pixels across each nail: enough for thin lines, without sending more than a model can use. */
const NAIL_WIDTH = 300;
/** Around each nail, for the rulers and the name of the finger. */
const MARGIN = { left: 36, top: 26, right: 20, bottom: 30 };
/** The scale of a `NailDrawing` answer: 0 to 10 along both sides. */
const RULER_MARKS = Array.from({ length: 11 }, (_, mark) => mark);
const TICK = 6;
const FONT_SIZE = 16;
/** Mitchell's values, which keep enlarged photos free of blocks and halos. */
const CUBIC = { b: 1 / 3, c: 1 / 3 };

const CELL_WIDTH = MARGIN.left + NAIL_WIDTH + MARGIN.right;
const nailHeight = (frame: NailFrame) => Math.round(NAIL_WIDTH * frame.aspect);

export function nailSheetSize(frames: readonly NailFrame[]): Size {
  return {
    width: CELL_WIDTH * frames.length,
    height: MARGIN.top + Math.max(...frames.map(nailHeight)) + MARGIN.bottom,
  };
}

/** Draws one nail upright with its top left corner at the origin. */
function drawNail(skia: SheetSkia, canvas: SkCanvas, photo: SkImage, frame: NailFrame) {
  const height = nailHeight(frame);
  const scale = NAIL_WIDTH / (frame.width * photo.width());
  canvas.save();
  canvas.clipRect(skia.XYWHRect(0, 0, NAIL_WIDTH, height), 1, true);
  canvas.translate(NAIL_WIDTH / 2, height / 2);
  canvas.rotate((-frame.rotation * 180) / Math.PI, 0, 0);
  canvas.scale(scale, scale);
  const { x, y } = frame.center;
  canvas.drawImageCubic(photo, -x * photo.width(), -y * photo.height(), CUBIC.b, CUBIC.c);
  canvas.restore();
}

function drawRulers(skia: SheetSkia, canvas: SkCanvas, typeface: SkTypeface, frame: NailFrame) {
  const height = nailHeight(frame);
  const paint = skia.Paint();
  paint.setColor(skia.Color('black'));
  const font = skia.Font(typeface, FONT_SIZE);
  for (const mark of RULER_MARKS) {
    const x = (NAIL_WIDTH * mark) / 10;
    const y = (height * mark) / 10;
    canvas.drawLine(x, -TICK, x, 0, paint);
    canvas.drawText(String(mark), x - FONT_SIZE / 4, -TICK - 2, paint, font);
    canvas.drawLine(-TICK, y, 0, y, paint);
    canvas.drawText(String(mark), TICK - MARGIN.left, y + FONT_SIZE / 3, paint, font);
  }
  const name = fingerNames[frame.finger].toLowerCase();
  canvas.drawText(name, NAIL_WIDTH / 2 - FONT_SIZE, height + FONT_SIZE + TICK, paint, font);
}

/** The parts of Skia that are needed, so that tests can pass in the one they draw with. */
type SheetSkia = Pick<typeof Skia, 'Color' | 'Font' | 'Paint' | 'Surface' | 'XYWHRect'>;

type NailSheetInput = { photo: SkImage; frames: readonly NailFrame[]; typeface: SkTypeface };

/**
 * Cuts the framed nails out of a photo and puts them side by side, tip up, each with the rulers
 * that a `NailDrawing` is measured with. Nothing else of the photo is on it.
 */
export function drawNailSheet(
  skia: SheetSkia,
  { photo, frames, typeface }: NailSheetInput,
): SkImage {
  const { width, height } = nailSheetSize(frames);
  const surface = skia.Surface.Make(width, height);
  if (!surface) throw new Error('Could not make the picture of the nails');
  const canvas = surface.getCanvas();
  canvas.clear(skia.Color('white'));
  frames.forEach((frame, index) => {
    canvas.save();
    canvas.translate(CELL_WIDTH * index + MARGIN.left, MARGIN.top);
    drawNail(skia, canvas, photo, frame);
    drawRulers(skia, canvas, typeface, frame);
    canvas.restore();
  });
  surface.flush();
  return surface.makeImageSnapshot();
}
