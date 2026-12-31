import { NAIL_WIDTH_LIMITS_MM } from '@/measure';

const { min, max, step } = NAIL_WIDTH_LIMITS_MM;

/** The next width up (1) or down (-1), on whole steps and within the limits. */
export function nextNailWidth(widthMm: number, direction: 1 | -1): number {
  const steps = widthMm / step;
  const next = (direction === 1 ? Math.floor(steps) + 1 : Math.ceil(steps) - 1) * step;
  return Math.min(max, Math.max(min, next));
}
