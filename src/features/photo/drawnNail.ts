import { FillType, type Skia, type SkImage } from '@shopify/react-native-skia';

import { markFillRule, markPath, type Size } from '@/nail-art';
import type { DrawnNail, NailDrawing } from '@/photo-analysis';

/** The parts of Skia that are needed, so that tests can pass in the one they draw with. */
type DrawingSkia = Pick<typeof Skia, 'Color' | 'Paint' | 'Path' | 'PathBuilder' | 'Surface'>;

const fillTypes = { winding: FillType.Winding, evenOdd: FillType.EvenOdd };

/** Paints a drawn nail over the whole picture, so that it can be laid beside its cut-out. */
export function drawDrawnNail(
  skia: DrawingSkia,
  { base, shapes }: DrawnNail,
  colors: NailDrawing['colors'],
  size: Size,
): SkImage {
  const surface = skia.Surface.Make(size.width, size.height);
  if (!surface) throw new Error('Could not make the picture of a drawing');
  const paintOf = (name: string) => {
    const paint = skia.Paint();
    paint.setAntiAlias(true);
    const color = colors.find((candidate) => candidate.name === name);
    if (color) paint.setColor(skia.Color(color.hex));
    return paint;
  };
  const canvas = surface.getCanvas();
  canvas.drawPaint(paintOf(base));
  shapes.forEach(({ color, mark }) => {
    const path = skia.Path.MakeFromSVGString(markPath(mark, size));
    if (!path) return;
    const filled = skia.PathBuilder.MakeFromPath(path).setFillType(fillTypes[markFillRule(mark)]);
    canvas.drawPath(filled.build(), paintOf(color));
  });
  surface.flush();
  return surface.makeImageSnapshot();
}
