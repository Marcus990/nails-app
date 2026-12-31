import type { Layer } from '@/domain/types';

type StepRange = {
  /** Draw this step and everything painted before it. All layers when left out. */
  throughStepId?: string;
  /** Every step id of the guide in order, so steps that skip this nail are understood. */
  stepIds?: readonly string[];
};

/**
 * Layers painted once `throughStepId` is finished. Without `stepIds` the order of the nail's own
 * layers is used. A step that is in neither list says nothing about progress, so all layers show.
 */
export function visibleLayers(
  layers: readonly Layer[],
  { throughStepId, stepIds = layers.map((layer) => layer.stepId) }: StepRange,
): readonly Layer[] {
  if (throughStepId === undefined) return layers;
  const last = stepIds.indexOf(throughStepId);
  if (last === -1) return layers;
  const finished = new Set(stepIds.slice(0, last + 1));
  return layers.filter((layer) => finished.has(layer.stepId));
}
