import { labDistance } from './color';
import { PhotoAnalysisError } from './errors';
import { fillUnknown, UNKNOWN } from './grid';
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

/** The remaining colour that looks most like the given one. */
function closestColor(analysis: PhotoAnalysis, swatchId: string): number {
  const removed = analysis.palette.find(({ id }) => id === swatchId);
  const [closest] = analysis.palette
    .filter(({ id }) => id !== swatchId)
    .map(({ id, lab }) => ({ id, distance: removed ? labDistance(lab, removed.lab) : 0 }))
    .sort((a, b) => a.distance - b.distance);
  if (!closest) throw new PhotoAnalysisError('last-color');
  return labelOf(analysis, closest.id);
}

/**
 * Removes a colour that is not polish, such as a reflection, shadow or skin. The colours around it
 * grow into the gap. A nail with no other colour takes the most similar remaining one.
 */
export function removeColor(analysis: PhotoAnalysis, swatchId: string): PhotoAnalysis {
  const removed = labelOf(analysis, swatchId);
  const fallback = closestColor(analysis, swatchId);
  return assembleAnalysis(
    analysis.colors,
    analysis.nails.map((nail) => {
      const remaining = nail.labels.map((label) => (label === removed ? UNKNOWN : label));
      const filled = fillUnknown(remaining, nail.gridWidth);
      return {
        ...nail,
        labels: nail.labels.map((label, cell) => {
          if (label === UNKNOWN) return UNKNOWN;
          const grown = filled[cell] ?? UNKNOWN;
          return grown === UNKNOWN ? fallback : grown;
        }),
      };
    }),
  );
}
