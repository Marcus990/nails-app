import { FINGERS, type Finger, type Guide, type Layer } from '@/domain/types';

export type TraceSelection = {
  finger: Finger;
  /** All steps when left out. */
  stepId?: string;
};

/** Starts on the requested finger and step, or on the first finger and all steps if they are unknown. */
export function initialSelection(
  { nails, steps }: Pick<Guide, 'nails' | 'steps'>,
  requested: { finger?: string; stepId?: string },
): TraceSelection {
  const nail = nails.find(({ finger }) => finger === requested.finger) ?? nails[0];
  const step = steps.find(({ id }) => id === requested.stepId);
  return { finger: nail?.finger ?? FINGERS[0], stepId: step?.id };
}

/** `not-painted`: the step skips this nail. `no-lines`: it only has full coats, which have no lines. */
export type TraceGap = 'not-painted' | 'no-lines';

export type TraceContent = {
  /** Everything painted on the nail, whatever the step. */
  allLayers: readonly Layer[];
  /** What the chosen step paints. */
  layers: readonly Layer[];
  /** What the steps before it painted. Empty when all steps are chosen. */
  earlierLayers: readonly Layer[];
  gap?: TraceGap;
};

export function hasLines(layers: readonly Layer[]): boolean {
  return layers.some(({ mark }) => mark.kind !== 'fill');
}

function findGap(layers: readonly Layer[]): TraceGap | undefined {
  if (layers.length === 0) return 'not-painted';
  return hasLines(layers) ? undefined : 'no-lines';
}

export function traceContent(
  { nails, steps }: Pick<Guide, 'nails' | 'steps'>,
  { finger, stepId }: TraceSelection,
): TraceContent {
  const allLayers = nails.find((nail) => nail.finger === finger)?.layers ?? [];
  const stepIds = steps.map(({ id }) => id);
  const earlierStepIds = new Set(stepId ? stepIds.slice(0, stepIds.indexOf(stepId)) : []);
  const layers = stepId ? allLayers.filter((layer) => layer.stepId === stepId) : allLayers;
  return {
    allLayers,
    layers,
    earlierLayers: allLayers.filter((layer) => earlierStepIds.has(layer.stepId)),
    gap: findGap(layers),
  };
}
