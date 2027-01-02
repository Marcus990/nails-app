import { FillType, TileMode, type Skia, type SkImage } from '@shopify/react-native-skia';

import type { Fade } from '@/domain/types';
import { fadeGradient, markFillRule, markPath, withAlpha, type Size } from '@/nail-art';
import type { DrawnNail, NailDrawing } from '@/photo-analysis';

/** The parts of Skia that are needed, so that tests can pass in the one they draw with. */
type DrawingSkia = Pick<
  typeof Skia,
  'Color' | 'Paint' | 'Path' | 'PathBuilder' | 'Shader' | 'Surface'
>;

const fillTypes = { winding: FillType.Winding, evenOdd: FillType.EvenOdd };

function fadeShader(skia: DrawingSkia, fade: Fade, hex: string, size: Size) {
  const { area, stops } = fadeGradient(fade, size);
  const colors = stops.map(({ opacity }) => skia.Color(withAlpha(hex, opacity)));
  const positions = stops.map(({ position }) => position);
  return area.kind === 'linear'
    ? skia.Shader.MakeLinearGradient(area.start, area.end, colors, positions, TileMode.Clamp)
    : skia.Shader.MakeRadialGradient(area.center, area.radius, colors, positions, TileMode.Clamp);
}

/** Paints a drawn nail over the whole picture, so that it can be laid beside its cut-out. */
export function drawDrawnNail(
  skia: DrawingSkia,
  { base, shapes }: DrawnNail,
  colors: NailDrawing['colors'],
  size: Size,
): SkImage {
  const surface = skia.Surface.Make(size.width, size.height);
  if (!surface) throw new Error('Could not make the picture of a drawing');
  const paintOf = (name: string, fade?: Fade) => {
    const paint = skia.Paint();
    paint.setAntiAlias(true);
    const color = colors.find((candidate) => candidate.name === name);
    if (color) paint.setColor(skia.Color(color.hex));
    if (color && fade) paint.setShader(fadeShader(skia, fade, color.hex, size));
    return paint;
  };
  const canvas = surface.getCanvas();
  canvas.drawPaint(paintOf(base));
  shapes.forEach(({ color, mark, fade }) => {
    const path = skia.Path.MakeFromSVGString(markPath(mark, size));
    if (!path) return;
    const filled = skia.PathBuilder.MakeFromPath(path).setFillType(fillTypes[markFillRule(mark)]);
    canvas.drawPath(filled.build(), paintOf(color, fade));
  });
  surface.flush();
  return surface.makeImageSnapshot();
}
