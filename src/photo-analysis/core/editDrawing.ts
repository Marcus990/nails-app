import { assembleDrawing } from './planDrawing';
import type { DrawnAnalysis } from './types';

/** Paints one colour's shapes in another colour. */
export function mergeDrawnColor(
  analysis: DrawnAnalysis,
  from: number,
  into: number,
): DrawnAnalysis {
  const change = (label: number) => (label === from ? into : label);
  return assembleDrawing(
    analysis.colors,
    analysis.nails.map((nail) => ({
      ...nail,
      base: change(nail.base),
      shapes: nail.shapes.map((shape) => ({ ...shape, label: change(shape.label) })),
    })),
  );
}

/** Leaves out one colour's shapes. Nails with it as their base get `background` instead. */
export function removeDrawnColor(
  analysis: DrawnAnalysis,
  removed: number,
  background: number,
): DrawnAnalysis {
  return assembleDrawing(
    analysis.colors,
    analysis.nails.map((nail) => ({
      ...nail,
      base: nail.base === removed ? background : nail.base,
      shapes: nail.shapes.filter(({ label }) => label !== removed),
    })),
  );
}
