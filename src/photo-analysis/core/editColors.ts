import { PhotoAnalysisError } from './errors';
import { removeLabel } from './fillGaps';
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
  const others = analysis.palette
    .filter(({ id }) => id !== swatchId)
    .map(({ id }) => labelOf(analysis, id));
  const filled = removeLabel(
    analysis.nails.map(({ labels, gridWidth }) => ({ labels, width: gridWidth })),
    analysis.colors.map(({ lab }) => lab),
    removed,
    others,
  );
  if (!filled) throw new PhotoAnalysisError('last-color');
  return assembleAnalysis(
    analysis.colors,
    analysis.nails.map((nail, index) => ({ ...nail, labels: filled[index] ?? nail.labels })),
  );
}
