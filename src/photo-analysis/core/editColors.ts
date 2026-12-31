import { polishDistance } from './color';
import { PhotoAnalysisError } from './errors';
import { fillGaps } from './fillGaps';
import { assembleAnalysis } from './planSteps';
import type { PhotoAnalysis } from './types';

function labelOf(analysis: PhotoAnalysis, swatchId: string): number {
  if (!analysis.palette.some(({ id }) => id === swatchId))
    throw new PhotoAnalysisError('unknown-color');
  return analysis.colors.findIndex(({ id }) => id === swatchId);
}

/** Paints one colour over with another, on every nail. */
export function mergeColors(
  analysis: PhotoAnalysis,
  fromId: string,
  intoId: string,
): PhotoAnalysis {
  const from = labelOf(analysis, fromId);
  const into = labelOf(analysis, intoId);
  if (from === into) return analysis;
  return assembleAnalysis(
    analysis.colors,
    analysis.nails.map((nail) => ({
      ...nail,
      labels: nail.labels.map((label) => (label === from ? into : label)),
    })),
  );
}

/**
 * Removes a colour that is not polish, such as a reflection, shadow or skin. The colours around it
 * grow into the gap. Where it was the background, the most similar remaining colour replaces it.
 */
export function removeColor(analysis: PhotoAnalysis, swatchId: string): PhotoAnalysis {
  const removed = labelOf(analysis, swatchId);
  const differenceOf = (label: number) => {
    const [first, second] = [analysis.colors[removed], analysis.colors[label]];
    return first && second ? polishDistance(first.lab, second.lab) : Infinity;
  };
  const [background] = analysis.palette
    .filter(({ id }) => id !== swatchId)
    .map(({ id }) => labelOf(analysis, id))
    .sort((a, b) => differenceOf(a) - differenceOf(b));
  if (background === undefined) throw new PhotoAnalysisError('last-color');
  return assembleAnalysis(
    analysis.colors,
    analysis.nails.map((nail) => ({
      ...nail,
      labels: fillGaps(nail.labels, nail.gridWidth, removed, { differenceOf, background }),
    })),
  );
}
