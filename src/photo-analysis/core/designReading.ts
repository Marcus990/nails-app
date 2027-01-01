import { arrayOf, isNumber, isString, oneOf, optional, shapeOf, type Guard } from '@/domain/guards';
import { FINGERS, NAIL_SHAPES, type Finger, type NailShape } from '@/domain/types';

/** Part of a nail, as fractions of its width and height with the tip at the top. */
export type Area = { left: number; top: number; right: number; bottom: number };

/** A polish by its name in the reading, and where on the nail it was used. */
export type ReadDetail = {
  color: string;
  /** Roughly around each painted shape. Left out when the colour can be anywhere on the nail. */
  areas?: Area[];
};

export type ReadNail = {
  finger: Finger;
  /** Name of the polish under everything else. */
  base: string;
  details: ReadDetail[];
};

/**
 * What someone, or an AI model, sees in a photo of painted nails: which polishes there are and
 * roughly where. It tells shade, shine and skin from polish, which colours alone cannot. The photo
 * itself decides the exact shades and outlines.
 */
export type DesignReading = {
  title: string;
  shape: NailShape;
  /** Shades of the skin beside the nails, as `#RRGGBB`. */
  skin: string[];
  /** Every polish once, as it looks in even light. */
  colors: { name: string; hex: string }[];
  nails: ReadNail[];
};

/** More than any design needs. Keeps a runaway answer from slowing the phone down. */
const MAX_COLORS = 16;
const MAX_SKIN_SHADES = 8;
const MAX_AREAS = 100;
const HEX = /^#[0-9a-f]{6}$/i;

const isHex: Guard<string> = (value): value is string => isString(value) && HEX.test(value);
const isArea = shapeOf<Area>({ left: isNumber, top: isNumber, right: isNumber, bottom: isNumber });

const isReading = shapeOf<DesignReading>({
  title: isString,
  shape: oneOf(NAIL_SHAPES),
  skin: arrayOf(isHex),
  colors: arrayOf(shapeOf<DesignReading['colors'][number]>({ name: isString, hex: isHex })),
  nails: arrayOf(
    shapeOf<ReadNail>({
      finger: oneOf(FINGERS),
      base: isString,
      details: arrayOf(shapeOf<ReadDetail>({ color: isString, areas: optional(arrayOf(isArea)) })),
    }),
  ),
});

const isUnique = (values: readonly string[]) => new Set(values).size === values.length;

/** Whether the parts of a reading refer to each other correctly. */
function isConsistent({ colors, skin, nails }: DesignReading): boolean {
  const names = colors.map(({ name }) => name);
  return (
    names.length > 0 &&
    names.length <= MAX_COLORS &&
    skin.length <= MAX_SKIN_SHADES &&
    isUnique(names) &&
    isUnique(nails.map(({ finger }) => finger)) &&
    nails.every(({ base, details }) => {
      const used = [base, ...details.map(({ color }) => color)];
      const areaCount = details.reduce((sum, { areas }) => sum + (areas?.length ?? 0), 0);
      return isUnique(used) && used.every((name) => names.includes(name)) && areaCount <= MAX_AREAS;
    })
  );
}

const clampToNail = (value: number) => Math.min(1, Math.max(0, value));

/** Keeps an area on the nail, since rough ones often reach a little past it. */
const limitArea = ({ left, top, right, bottom }: Area): Area => ({
  left: clampToNail(Math.min(left, right)),
  top: clampToNail(Math.min(top, bottom)),
  right: clampToNail(Math.max(left, right)),
  bottom: clampToNail(Math.max(top, bottom)),
});

/**
 * Checks a reading that came from outside the app. Undefined when it cannot be used, so that the
 * caller can go on without one.
 */
export function parseDesignReading(value: unknown): DesignReading | undefined {
  if (!isReading(value) || !isConsistent(value)) return undefined;
  const nails = value.nails.map((nail) => ({
    ...nail,
    details: nail.details.map(({ color, areas }) =>
      // No areas at all would mean that the colour is nowhere, which contradicts naming it.
      areas && areas.length > 0 ? { color, areas: areas.map(limitArea) } : { color },
    ),
  }));
  return { ...value, nails };
}
