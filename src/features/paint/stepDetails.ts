import {
  FINGERS,
  type Finger,
  type Guide,
  type Layer,
  type SavedSet,
  type Swatch,
} from '@/domain/types';

function stepLayers(guide: Guide, stepId: string, finger?: Finger): Layer[] {
  return guide.nails
    .filter((nail) => finger === undefined || nail.finger === finger)
    .flatMap((nail) => nail.layers.filter((layer) => layer.stepId === stepId));
}

/** Where to pick up a set again. Equals the number of steps when all of them are done. */
export function firstUnfinishedStep({ guide, completedStepIds }: SavedSet): number {
  const index = guide.steps.findIndex((step) => !completedStepIds.includes(step.id));
  return index === -1 ? guide.steps.length : index;
}

/** Whether a step draws anything. A clear top coat, for example, does not. */
export function hasMarks(guide: Guide, stepId: string): boolean {
  return stepLayers(guide, stepId).length > 0;
}

/** Nails to work on in a step, thumb first. A step without marks, like a top coat, covers all. */
export function fingersInStep(guide: Guide, stepId: string): Finger[] {
  const covers = (finger: Finger) =>
    !hasMarks(guide, stepId) || stepLayers(guide, stepId, finger).length > 0;
  return FINGERS.filter(
    (finger) => guide.nails.some((nail) => nail.finger === finger) && covers(finger),
  );
}

/**
 * The nail to work on after `current`, going round to the first one again. Undefined when the step
 * has no other nail. `current` may be a nail that the step does not paint.
 */
export function nextFinger(fingers: readonly Finger[], current: Finger): Finger | undefined {
  const others = fingers.filter((finger) => finger !== current);
  const position = FINGERS.indexOf(current);
  return others.find((finger) => FINGERS.indexOf(finger) > position) ?? others[0];
}

/** Colours used in a step, in the order of the guide. Pass a finger for that nail alone. */
export function swatchesInStep(guide: Guide, stepId: string, finger?: Finger): Swatch[] {
  const used = new Set(stepLayers(guide, stepId, finger).map((layer) => layer.swatchId));
  return guide.swatches.filter((swatch) => used.has(swatch.id));
}
