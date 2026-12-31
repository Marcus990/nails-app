import { labDistance, shineDistance } from './color';
import { removeLabel } from './fillGaps';
import { forEachNeighbor, UNKNOWN } from './grid';
import { labAt, type SampledNail } from './sampleNail';
import type { Lab } from './types';

/** Cells to either side over which a colour must hold to be steady. About a thin brush line. */
const REACH = 3;
/** The largest change of colour, in Lab, over that distance on steady polish. */
const MAX_CHANGE = 4;
/**
 * Polish is steady in at least this share of the places with room to tell. Measured on real photos:
 * most reflections stay below 0.14, and painted light colours start at about 0.25.
 */
const MIN_STEADY_SHARE = 0.18;
/** With less room than this, as in tiny dots, nothing can be said about a colour. */
const MIN_ROOM_SHARE = 0.4;
/** Nearly white shine looks the same as white dots, so it stays and the user can remove it. */
const WHITE = { minLightness: 88, maxChroma: 14 };
/** A colour this close to a polish with white light on it can be a reflection on that polish. */
const MAX_SHINE_DISTANCE = 8;
/** A reflection has the polish under it along at least this share of its outline. */
const MIN_CONTACT = 0.15;
/** A reflection is at least this much lighter than the polish, in Lab lightness. */
const MIN_CONTRAST = 2;

/** Nails with a colour label per cell. */
export type Labeled = { nails: readonly SampledNail[]; labels: readonly Uint8Array[] };

type Steadiness = { area: number; room: number; steady: number };

/** Counts where each colour could be steady, along a row or a column, and where it is. */
function measureSteadiness({ nails, labels }: Labeled): Map<number, Steadiness> {
  const found = new Map<number, Steadiness>();
  nails.forEach((nail, index) => {
    const own = labels[index] ?? new Uint8Array();
    own.forEach((label, cell) => {
      if (label === UNKNOWN) return;
      const counts = found.get(label) ?? { area: 0, room: 0, steady: 0 };
      found.set(label, counts);
      counts.area++;
      const color = labAt(nail, cell);
      const sides = [1, nail.width]
        .map((stride) => [cell - stride * REACH, cell + stride * REACH])
        .filter((pair) => pair.every((other) => own[other] === label));
      if (sides.length === 0) return;
      counts.room++;
      const holds = (other: number) => labDistance(labAt(nail, other), color) < MAX_CHANGE;
      if (sides.some((pair) => pair.every(holds))) counts.steady++;
    });
  });
  return found;
}

const isWhite = ([lightness, a, b]: Lab) =>
  lightness >= WHITE.minLightness && Math.hypot(a, b) <= WHITE.maxChroma;

/** For a colour, the share of its outline that each other colour touches. */
function outlineShares({ nails, labels }: Labeled, label: number): Map<number, number> {
  const counts = new Map<number, number>();
  let length = 0;
  nails.forEach(({ width }, index) => {
    const own = labels[index] ?? new Uint8Array();
    own.forEach((value, cell) => {
      if (value !== label) return;
      forEachNeighbor(cell, width, own.length, (neighbor) => {
        const other = own[neighbor] ?? UNKNOWN;
        if (other === label || other === UNKNOWN) return;
        length++;
        counts.set(other, (counts.get(other) ?? 0) + 1);
      });
    });
  });
  return new Map([...counts].map(([other, count]) => [other, count / length]));
}

/**
 * Colours that are only light reflected by the polish beside them. Two things give shine away: it
 * keeps changing, where polish is steady, and it is its neighbour's colour with white light added.
 * Each alone also fits some polish, such as blurry dots or a pale shade of the base.
 */
function findShine(labeled: Labeled, colors: readonly Lab[]): number[] {
  const isShineOn = (color: Lab, polish: Lab | undefined) =>
    polish !== undefined &&
    color[0] - polish[0] > MIN_CONTRAST &&
    shineDistance(color, polish) < MAX_SHINE_DISTANCE;
  return [...measureSteadiness(labeled)]
    .filter(
      ([, { area, room, steady }]) =>
        room >= area * MIN_ROOM_SHARE && steady < room * MIN_STEADY_SHARE,
    )
    .map(([label]) => label)
    .filter((label) => {
      const color = colors[label];
      if (!color || isWhite(color)) return false;
      return [...outlineShares(labeled, label)].some(
        ([other, share]) => share >= MIN_CONTACT && isShineOn(color, colors[other]),
      );
    });
}

/** Stops trusting the cells that changed, as they show the reflection and not their polish. */
function distrustChanged(nail: SampledNail, before: Uint8Array, after: Uint8Array): SampledNail {
  return {
    ...nail,
    trusted: nail.trusted.map((value, cell) => (before[cell] === after[cell] ? value : 0)),
  };
}

/**
 * Gives reflections back to the polish they lie on. Works from the brightest colour down, because a
 * reflection fades outwards through several colours, each lying on the next.
 */
export function removeShine(labeled: Labeled, colors: readonly Lab[]): Labeled {
  const { nails, labels } = labeled;
  const lightnessOf = (label: number) => colors[label]?.[0] ?? 0;
  const inUse = new Set(labels.flatMap((own) => [...own]));
  inUse.delete(UNKNOWN);
  const filled = findShine(labeled, colors)
    .sort((a, b) => lightnessOf(b) - lightnessOf(a))
    .reduce<readonly Uint8Array[]>((current, label) => {
      inUse.delete(label);
      const grids = nails.map(({ width }, index) => ({
        labels: current[index] ?? new Uint8Array(),
        width,
      }));
      return removeLabel(grids, colors, label, [...inUse]) ?? current;
    }, labels);
  return {
    labels: filled,
    nails: nails.map((nail, index) =>
      distrustChanged(nail, labels[index] ?? nail.mask, filled[index] ?? nail.mask),
    ),
  };
}
