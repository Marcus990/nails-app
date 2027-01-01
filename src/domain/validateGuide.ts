import { fadeProblems, markProblems, opacityProblems } from './markProblems';
import { stepTextProblems } from './stepText';
import type { Guide, Layer } from './types';

function duplicates(ids: string[]): string[] {
  return ids.filter((id, index) => ids.indexOf(id) !== index);
}

function layerProblems({ mark, opacity, fade }: Layer): string[] {
  return [
    ...markProblems(mark),
    ...(opacity === undefined ? [] : opacityProblems(opacity)),
    ...(fade ? fadeProblems(fade) : []),
  ];
}

/** Returns a readable list of problems; an empty list means the guide is usable. */
export function validateGuide(guide: Guide): string[] {
  const problems: string[] = [];
  const stepIds = guide.steps.map((step) => step.id);
  const swatchIds = guide.swatches.map((swatch) => swatch.id);
  const layers = guide.nails.flatMap((nail) => nail.layers);

  if (guide.steps.length === 0) problems.push('has no steps');
  if (guide.nails.length < 1 || guide.nails.length > 5) problems.push('needs one to five nails');

  duplicates(stepIds).forEach((id) => problems.push(`repeats step "${id}"`));
  duplicates(swatchIds).forEach((id) => problems.push(`repeats swatch "${id}"`));
  duplicates(guide.nails.map((nail) => nail.finger)).forEach((finger) =>
    problems.push(`repeats finger "${finger}"`),
  );

  guide.swatches
    .filter((swatch) => !/^#[0-9A-F]{6}$/i.test(swatch.hex))
    .forEach((swatch) => problems.push(`swatch "${swatch.id}" has an invalid colour`));

  guide.steps.forEach((step) =>
    stepTextProblems(step, swatchIds).forEach((problem) =>
      problems.push(`step "${step.id}" ${problem}`),
    ),
  );

  guide.steps
    .filter(({ tools }) => tools.length === 0)
    .forEach(({ id }) => problems.push(`step "${id}" has no tool`));

  layers.forEach((layer) => {
    if (!stepIds.includes(layer.stepId)) problems.push(`uses unknown step "${layer.stepId}"`);
    if (!swatchIds.includes(layer.swatchId))
      problems.push(`uses unknown swatch "${layer.swatchId}"`);
  });

  guide.nails.forEach((nail) => {
    const order = nail.layers.map((layer) => stepIds.indexOf(layer.stepId));
    if (order.some((step, index) => index > 0 && step < (order[index - 1] ?? 0)))
      problems.push(`paints ${nail.finger} layers out of step order`);

    nail.layers.forEach((layer) =>
      layerProblems(layer).forEach((problem) =>
        problems.push(`${nail.finger} ${layer.mark.kind} in step "${layer.stepId}": ${problem}`),
      ),
    );
  });

  return problems;
}
