import { labDistance } from './color';
import type { DetailSettings } from './detailSettings';
import { fillUnknown, findComponents, forEachNeighbor, UNKNOWN, type Component } from './grid';
import type { Lab } from './types';

const MAJORITY_PASSES = 2;
/** Narrower bands, in cells, are about 0.3 mm: thinner than a brush can paint on purpose. */
const MAX_BLEND_WIDTH = 2.6;
/** How far a blend may sit from the straight line between two colours, as a share of their gap. */
const MAX_BLEND_OFFSET = 0.3;
/** Each side of a blend touches at least this share of its outline. */
const MIN_BLEND_CONTACT = 0.2;

/** Replaces each cell with the most common label around it. Ties keep the cell as it is. */
function majorityFilter(labels: Uint8Array, width: number): Uint8Array {
  const result = labels.slice();
  const window = [-width - 1, -width, -width + 1, -1, 0, 1, width - 1, width, width + 1];
  const counts = new Uint8Array(UNKNOWN + 1);
  const height = labels.length / width;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const cell = y * width + x;
      const own = labels[cell] ?? UNKNOWN;
      if (own === UNKNOWN) continue;
      for (const offset of window) counts[labels[cell + offset] ?? UNKNOWN]!++;
      let best = own;
      for (const offset of window) {
        const label = labels[cell + offset] ?? UNKNOWN;
        if (label !== UNKNOWN && (counts[label] ?? 0) > (counts[best] ?? 0)) best = label;
      }
      for (const offset of window) counts[labels[cell + offset] ?? UNKNOWN] = 0;
      result[cell] = best;
    }
  }
  return result;
}

type Outline = { length: number; touching: Map<number, number> };

/** Counts the cell sides around a component and which labels lie across them. */
function outlineOf(cells: number[], labels: Uint8Array, width: number): Outline {
  const own = labels[cells[0] ?? 0];
  const touching = new Map<number, number>();
  let length = 0;
  cells.forEach((cell) =>
    forEachNeighbor(cell, width, labels.length, (neighbor) => {
      const label = labels[neighbor] ?? UNKNOWN;
      if (label === own) return;
      length++;
      if (label !== UNKNOWN) touching.set(label, (touching.get(label) ?? 0) + 1);
    }),
  );
  return { length, touching };
}

function isBetween(color: Lab, first: Lab, second: Lab): boolean {
  const gap = labDistance(first, second);
  const detour = labDistance(color, first) + labDistance(color, second) - gap;
  return detour < gap * MAX_BLEND_OFFSET;
}

/** Whether a thin band is only the camera's mix of the colours on either side of it. */
function isBlend(
  cells: number[],
  labels: Uint8Array,
  width: number,
  palette: readonly Lab[],
): boolean {
  const { length, touching } = outlineOf(cells, labels, width);
  if ((2 * cells.length) / length > MAX_BLEND_WIDTH) return false;
  const sides = [...touching].sort((a, b) => b[1] - a[1]).slice(0, 2);
  const [first, second] = sides.map(([label]) => palette[label]);
  const own = palette[labels[cells[0] ?? 0] ?? UNKNOWN];
  if (!first || !second || !own) return false;
  if (sides.some(([, count]) => count < length * MIN_BLEND_CONTACT)) return false;
  return isBetween(own, first, second);
}

/**
 * Makes components unknown when they match, then lets their surroundings fill them in. The largest
 * one always stays, so that a very busy nail (glitter) still ends up with a colour.
 */
function dissolve(
  labels: Uint8Array,
  width: number,
  shouldDissolve: (cells: number[], label: number) => boolean,
): Uint8Array {
  const { list } = findComponents(labels, width);
  const largest = list.reduce<Component | undefined>(
    (best, component) => (best && best.cells.length >= component.cells.length ? best : component),
    undefined,
  );
  const matches = list.filter(
    (component) => component !== largest && shouldDissolve(component.cells, component.label),
  );
  if (matches.length === 0) return labels;
  const result = labels.slice();
  matches.forEach(({ cells }) => cells.forEach((cell) => (result[cell] = UNKNOWN)));
  return fillUnknown(result, width);
}

/** Removes noise, camera blends and specks, leaving shapes that a person could paint. */
export function cleanLabels(
  labels: Uint8Array,
  width: number,
  nailArea: number,
  palette: readonly Lab[],
  settings: DetailSettings,
): Uint8Array {
  let result = labels;
  for (let pass = 0; pass < MAJORITY_PASSES; pass++) result = majorityFilter(result, width);
  result = dissolve(result, width, (cells) => isBlend(cells, result, width, palette));
  return dissolve(result, width, (cells) => cells.length < nailArea * settings.minPieceShare);
}

/** Paints over colours that are too rare on every nail. The most common colour always stays. */
export function dropRareColors(
  nails: readonly { labels: Uint8Array; width: number; area: number }[],
  minColorShare: number,
): Uint8Array[] {
  const largestShare = new Map<number, number>();
  nails.forEach(({ labels, area }) => {
    const counts = new Map<number, number>();
    labels.forEach((label) => {
      if (label !== UNKNOWN) counts.set(label, (counts.get(label) ?? 0) + 1);
    });
    counts.forEach((count, label) =>
      largestShare.set(label, Math.max(largestShare.get(label) ?? 0, count / area)),
    );
  });
  const isRare = (label: number) => (largestShare.get(label) ?? 0) < minColorShare;
  return nails.map(({ labels, width }) => dissolve(labels, width, (_, label) => isRare(label)));
}
