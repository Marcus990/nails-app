import {
  arrayOf,
  isBoolean,
  isNumber,
  isString,
  oneOf,
  optional,
  shapeOf,
  type Guard,
} from '@/domain/guards';
import { FINGERS, type Finger, type Mark, type Point } from '@/domain/types';

import { matchPolishes } from './matchPolishes';

/** One painted shape. `color` is the name of a polish in the drawing. */
export type DrawnShape = {
  color: string;
  mark: Extract<Mark, { kind: 'dots' | 'stroke' | 'blob' | 'contour' }>;
};

/** A nail as it is painted: a full base coat, then each shape on top of the ones before it. */
export type DrawnNail = { finger: Finger; base: string; shapes: DrawnShape[] };

/** A whole design redrawn from a photo by someone, or an AI model, who recognises what is on it. */
export type NailDrawing = {
  /** Every polish once. */
  colors: { name: string; hex: string }[];
  nails: DrawnNail[];
};

/**
 * What a model sends, chosen so that it is easy to write while looking at a nail with a ruler along
 * two sides: points are [across, down] from 0 to `RULER`, and sizes use the ruler across the nail.
 */
type RulerPoint = [across: number, down: number];
type SentShape =
  | { kind: 'dot'; color: string; radius: number; at: RulerPoint[] }
  | { kind: 'line'; color: string; width: number; points: RulerPoint[]; sharp?: boolean }
  | { kind: 'area'; color: string; points: RulerPoint[]; sharp?: boolean };
type SentNail = { finger: Finger; base: string; shapes: SentShape[] };
type SentDrawing = { colors: NailDrawing['colors']; nails: SentNail[] };

const RULER = 10;

/** More than any design needs. Keeps a runaway answer from slowing the phone down. */
const MAX_COLORS = 16;
const MAX_SHAPES = 200;
const MAX_POINTS = 2000;
const MAX_NAME_LENGTH = 40;
/** How far past the edge a point may be, in nail space. Shapes often run off the nail. */
const MARGIN = 0.2;

/** Models are asked for #RRGGBB, but some leave out the #. */
const HEX = /^#?[0-9a-f]{6}$/i;
/** Braces mark colour references in step text. */
const BRACES = /[{}]/;

const isHex: Guard<string> = (value): value is string => isString(value) && HEX.test(value);
const isName: Guard<string> = (value): value is string =>
  isString(value) &&
  value.trim().length > 0 &&
  value.length <= MAX_NAME_LENGTH &&
  !BRACES.test(value);
const isSize: Guard<number> = (value): value is number => isNumber(value) && value > 0;
const isRulerPoint: Guard<RulerPoint> = (value): value is RulerPoint =>
  Array.isArray(value) && value.length === 2 && value.every(isNumber);

/** One point still makes a line: a dab of polish. An area needs three. */
const atLeast =
  (count: number): Guard<RulerPoint[]> =>
  (value): value is RulerPoint[] =>
    arrayOf(isRulerPoint)(value) && value.length >= count;

type SentShapeOf<Kind extends SentShape['kind']> = Extract<SentShape, { kind: Kind }>;

const isDot = shapeOf<SentShapeOf<'dot'>>({
  kind: oneOf(['dot']),
  color: isString,
  radius: isSize,
  at: atLeast(1),
});
const isLine = shapeOf<SentShapeOf<'line'>>({
  kind: oneOf(['line']),
  color: isString,
  width: isSize,
  points: atLeast(1),
  sharp: optional(isBoolean),
});
const isFilledArea = shapeOf<SentShapeOf<'area'>>({
  kind: oneOf(['area']),
  color: isString,
  points: atLeast(3),
  sharp: optional(isBoolean),
});
const isShape: Guard<SentShape> = (value): value is SentShape =>
  isDot(value) || isLine(value) || isFilledArea(value);

const isSentDrawing = shapeOf<SentDrawing>({
  colors: arrayOf(shapeOf<SentDrawing['colors'][number]>({ name: isName, hex: isHex })),
  nails: arrayOf(
    shapeOf<SentNail>({ finger: oneOf(FINGERS), base: isString, shapes: arrayOf(isShape) }),
  ),
});

const isUnique = (values: readonly string[]) => new Set(values).size === values.length;
const pointsOf = (shape: SentShape) => (shape.kind === 'dot' ? shape.at : shape.points);

/** Whether the parts refer to each other correctly and are few enough to work with. */
function isConsistent({ colors, nails }: SentDrawing): boolean {
  const names = colors.map(({ name }) => name);
  const shapes = nails.flatMap((nail) => nail.shapes);
  const used = [...nails.map(({ base }) => base), ...shapes.map(({ color }) => color)];
  return (
    nails.length > 0 &&
    names.length <= MAX_COLORS &&
    shapes.length <= MAX_SHAPES &&
    shapes.reduce((sum, shape) => sum + pointsOf(shape).length, 0) <= MAX_POINTS &&
    isUnique(names) &&
    isUnique(nails.map(({ finger }) => finger)) &&
    used.every((name) => names.includes(name))
  );
}

const isUsable: Guard<SentDrawing> = (value): value is SentDrawing =>
  isSentDrawing(value) && isConsistent(value);

const toHex = (sent: string) => `#${sent.replace('#', '').toUpperCase()}`;

const clamp = (value: number) => Math.min(1 + MARGIN, Math.max(-MARGIN, value));
const toNailSpace = ([across, down]: RulerPoint): Point => ({
  x: clamp(across / RULER),
  y: clamp(down / RULER),
});

function toMark(shape: SentShape): DrawnShape['mark'] {
  const points = pointsOf(shape).map(toNailSpace);
  switch (shape.kind) {
    case 'dot':
      return { kind: 'dots', centers: points, radius: shape.radius / RULER };
    case 'line':
      return { kind: 'stroke', points, width: shape.width / RULER, sharp: shape.sharp ?? false };
    case 'area':
      return shape.sharp ? { kind: 'contour', loops: [points] } : { kind: 'blob', points };
  }
}

/**
 * Checks a drawing that came from outside the app and turns it into marks that the app can paint.
 * Undefined when it cannot be used, so that the caller can go on without one.
 */
export function parseNailDrawing(value: unknown): NailDrawing | undefined {
  if (!isUsable(value)) return undefined;
  return {
    colors: value.colors.map(({ name, hex }) => ({ name, hex: toHex(hex) })),
    nails: value.nails.map(({ finger, base, shapes }) => ({
      finger,
      base,
      shapes: shapes.map((shape) => ({ color: shape.color, mark: toMark(shape) })),
    })),
  };
}

/**
 * Puts drawings of single nails together into one that `parseNailDrawing` reads, with one palette
 * for all of them. Undefined when any of them cannot be used.
 */
export function joinNailDrawings(values: readonly unknown[]): unknown {
  if (!values.every(isUsable)) return undefined;
  const { colors, names } = matchPolishes(
    values.map((drawing) => drawing.colors.map(({ name, hex }) => ({ name, hex: toHex(hex) }))),
  );
  const nails = values.flatMap((drawing, index) => {
    const shared = (name: string) => names[index]?.get(name) ?? name;
    return drawing.nails.map((nail) => ({
      ...nail,
      base: shared(nail.base),
      shapes: nail.shapes.map((shape) => ({ ...shape, color: shared(shape.color) })),
    }));
  });
  return { colors, nails };
}
