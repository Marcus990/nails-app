import type { Layer, Mark } from '@/domain/types';

/** Layers that share a step and a colour, in painting order. */
export function paint(
  stepId: string,
  swatchId: string,
  marks: Mark | Mark[],
  finish: Pick<Layer, 'opacity' | 'fade'> = {},
): Layer[] {
  return [marks].flat().map((mark) => ({ stepId, swatchId, mark, ...finish }));
}
