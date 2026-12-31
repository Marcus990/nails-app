import type { Fade, Mark, Point } from './types';

/**
 * How far outside the nail, in nail space, a point may lie. Strokes and motifs often run off the
 * edge on purpose; anything further away would not be visible and is almost certainly a mistake.
 */
export const EDGE_TOLERANCE = 0.25;

const MIN_PETALS = 3;
const MIN_COUNT = 1;
const MIN_LOOP_POINTS = 3;

type MarkKind = Mark['kind'];
type MarkByKind = { [K in MarkKind]: Extract<Mark, { kind: K }> };

function finite(name: string, value: number): string[] {
  return Number.isFinite(value) ? [] : [`${name} must be a number`];
}

function positive(name: string, value: number): string[] {
  return Number.isFinite(value) && value > 0 ? [] : [`${name} must be more than 0`];
}

function atLeast(name: string, value: number, minimum: number): string[] {
  return Number.isFinite(value) && value >= minimum ? [] : [`${name} must be at least ${minimum}`];
}

function isNearNail(value: number): boolean {
  // Written so that NaN counts as outside.
  return value >= -EDGE_TOLERANCE && value <= 1 + EDGE_TOLERANCE;
}

function onNail(name: string, { x, y }: Point): string[] {
  return isNearNail(x) && isNearNail(y) ? [] : [`${name} is off the nail`];
}

function pointList(name: string, points: readonly Point[], minimum = MIN_COUNT): string[] {
  return [
    ...atLeast(`number of ${name}`, points.length, minimum),
    ...(points.every((point) => onNail(name, point).length === 0)
      ? []
      : [`some ${name} are off the nail`]),
  ];
}

function motif({ center, radius }: { center: Point; radius: number }): string[] {
  return [...onNail('center', center), ...positive('radius', radius)];
}

const MARK_RULES: { [K in MarkKind]: (mark: MarkByKind[K]) => string[] } = {
  fill: () => [],
  french: ({ depth }) => positive('depth', depth),
  dots: ({ centers, radius }) => [...pointList('centers', centers), ...positive('radius', radius)],
  stroke: ({ points, width }) => [...pointList('points', points), ...positive('width', width)],
  flower: (mark) => [...motif(mark), ...atLeast('petals', mark.petals, MIN_PETALS)],
  heart: motif,
  star: motif,
  bow: motif,
  leaf: ({ base, length, angle }) => [
    ...onNail('base', base),
    ...positive('length', length),
    ...finite('angle', angle),
  ],
  checks: ({ columns }) => atLeast('columns', columns, MIN_COUNT),
  bands: ({ count, width }) => [...atLeast('count', count, MIN_COUNT), ...positive('width', width)],
  blob: ({ points }) => pointList('points', points, MIN_LOOP_POINTS),
  contour: ({ loops }) => [
    ...atLeast('number of loops', loops.length, MIN_COUNT),
    ...loops.flatMap((loop) => pointList('loop points', loop, MIN_LOOP_POINTS)),
  ],
};

function applyRules<K extends MarkKind>(kind: K, mark: MarkByKind[K]): string[] {
  return MARK_RULES[kind](mark);
}

/** Returns a readable list of reasons why a mark cannot be drawn; empty when it can. */
export function markProblems(mark: Mark): string[] {
  return applyRules(mark.kind, mark);
}

export function opacityProblems(opacity: number): string[] {
  return opacity >= 0 && opacity <= 1 ? [] : ['opacity must be from 0 to 1'];
}

export function fadeProblems({ extent }: Fade): string[] {
  return positive('fade extent', extent);
}
