import type { Fade, Point } from '@/domain/types';

import type { Size } from './coordinates';

export type GradientArea =
  { kind: 'linear'; start: Point; end: Point } | { kind: 'radial'; center: Point; radius: number };

export type FadeGradient = {
  area: GradientArea;
  /** Position along the gradient and how much of the colour is left there, both 0 to 1. */
  stops: { position: number; opacity: number }[];
};

/** An eased falloff looks airbrushed; a straight one leaves a visible edge at each end. */
const FADE_STOPS = [0, 0.25, 0.5, 0.75, 1].map((position) => ({
  position,
  opacity: 1 - position ** 2 * (3 - 2 * position),
}));
/** Skia needs a gradient with some length. */
const MIN_REACH = 0.001;

const FADE_AREAS: Record<Fade['from'], (reach: number, size: Size) => GradientArea> = {
  tip: (reach) => ({ kind: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: reach } }),
  cuticle: (reach, { height }) => ({
    kind: 'linear',
    start: { x: 0, y: height },
    end: { x: 0, y: height - reach },
  }),
  center: (reach, { width, height }) => ({
    kind: 'radial',
    center: { x: width / 2, y: height / 2 },
    radius: reach,
  }),
};

/** The colour is full where the fade starts and gone after `extent` nail widths. */
export function fadeGradient({ from, extent }: Fade, size: Size): FadeGradient {
  const reach = Math.max(MIN_REACH, extent) * size.width;
  return { area: FADE_AREAS[from](reach, size), stops: FADE_STOPS };
}
