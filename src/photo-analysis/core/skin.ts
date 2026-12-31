import { polishDistance } from './color';
import { fillPatches } from './fillGaps';
import { findComponents, forEachNeighbor } from './grid';
import { relabel, type Labeled } from './labeled';
import { createCellReader, labAt, type SampledNail } from './sampleNail';
import type { Lab, PixelImage } from './types';

/**
 * Where to look for skin, in cells beyond the outline. Closer cells may still show polish when the
 * outline is a little tight, and further ones another finger.
 */
const NEAREST = 5;
const FURTHEST = 18;
/** Every third cell is plenty to know the colours beside the nail. */
const SPACING = 3;
/** Skin changes around the nail, so each cell is compared with what lies this close, in cells. */
const REACH = 16;
/** Fewer samples than this say nothing, as beside the border of the photo. */
const MIN_SAMPLES = 8;
/** A cell looks like skin if it is this close to at least `MIN_MATCHES` of the samples. */
const MAX_DISTANCE = 9;
const MIN_MATCHES = 0.15;
/** An outline is rarely further off than this, in cells. */
const MAX_DEPTH = 20;
/** Skin stays within that depth, apart from a few stray cells. */
const MAX_DEEP_SHARE = 0.1;
/** Checking every fourth cell of a patch gives the same answer sooner. */
const CELL_STEP = 4;
/**
 * Share of a patch that must look like the skin beside it. Measured on real photos: painted shapes
 * stay below 0.1, and skin in shadow starts at about 0.2.
 */
const MIN_SKIN_SHARE = 0.2;
/** The same for a colour that is also used further in, which makes it much more likely polish. */
const MIN_SKIN_SHARE_OF_POLISH = 0.5;

type Sample = { column: number; row: number; lab: Lab };

/** Steps from the cells beside the nail inwards, and 0 off the nail. */
function depthsOf({ mask, width }: SampledNail): Uint16Array {
  const depths = new Uint16Array(mask.length);
  const queue: number[] = [];
  mask.forEach((inside, cell) => {
    if (inside !== 1) return;
    const column = cell % width;
    const isEdge =
      column === 0 ||
      column === width - 1 ||
      mask[cell - 1] !== 1 ||
      mask[cell + 1] !== 1 ||
      mask[cell - width] !== 1 ||
      mask[cell + width] !== 1;
    if (!isEdge) return;
    depths[cell] = 1;
    queue.push(cell);
  });
  // The queue grows while it is walked, from the edge inwards.
  for (let next = 0; next < queue.length; next++) {
    const cell = queue[next] ?? 0;
    forEachNeighbor(cell, width, mask.length, (neighbor) => {
      if (mask[neighbor] !== 1 || depths[neighbor] !== 0) return;
      depths[neighbor] = (depths[cell] ?? 0) + 1;
      queue.push(neighbor);
    });
  }
  return depths;
}

/** Colours of the photo in a band around the outline. */
function sampleSurroundings(image: PixelImage, nail: SampledNail): Sample[] {
  const { mask, width, height, frame } = nail;
  const isOnNail = (column: number, row: number) =>
    column >= 0 && column < width && row >= 0 && row < height && mask[row * width + column] === 1;
  const isWithin = (column: number, row: number, distance: number) =>
    isOnNail(column - distance, row) ||
    isOnNail(column + distance, row) ||
    isOnNail(column, row - distance) ||
    isOnNail(column, row + distance);
  const readCell = createCellReader(image, frame);
  const samples: Sample[] = [];
  for (let row = -FURTHEST; row < height + FURTHEST; row += SPACING) {
    for (let column = -FURTHEST; column < width + FURTHEST; column += SPACING) {
      if (isOnNail(column, row) || isWithin(column, row, NEAREST)) continue;
      if (!isWithin(column, row, FURTHEST)) continue;
      const lab = readCell(column, row);
      if (lab) samples.push({ column, row, lab });
    }
  }
  return samples;
}

/** Tells whether the photo looks the same at a cell as it does just beside the nail. */
function createSkinTest(image: PixelImage, nail: SampledNail): (cell: number) => boolean {
  const samples = sampleSurroundings(image, nail);
  return (cell) => {
    const column = cell % nail.width;
    const row = Math.floor(cell / nail.width);
    const nearby = samples.filter(
      (sample) => Math.abs(sample.column - column) <= REACH && Math.abs(sample.row - row) <= REACH,
    );
    if (nearby.length < MIN_SAMPLES) return false;
    const lab = labAt(nail, cell);
    const matches = nearby.filter((sample) => polishDistance(sample.lab, lab) < MAX_DISTANCE);
    return matches.length >= nearby.length * MIN_MATCHES;
  };
}

/** Whether some cells reach further in than skin does. */
const reachesIn = (cells: readonly number[], depths: Uint16Array) =>
  cells.filter((cell) => (depths[cell] ?? 0) > MAX_DEPTH).length > cells.length * MAX_DEEP_SHARE;

/** Colours that are used in the middle of a nail. */
function findInnerColors({ nails, labels }: Labeled, depths: readonly Uint16Array[]): Set<number> {
  const inner = new Set<number>();
  nails.forEach(({ width }, index) =>
    findComponents(labels[index] ?? new Uint8Array(), width).list.forEach(({ label, cells }) => {
      if (reachesIn(cells, depths[index] ?? new Uint16Array())) inner.add(label);
    }),
  );
  return inner;
}

/** Labels of one nail without its patches of skin. */
function withoutSkin(
  image: PixelImage,
  nail: SampledNail,
  labels: Uint8Array,
  depths: Uint16Array,
  innerColors: ReadonlySet<number>,
): Uint8Array {
  const isSkinAt = createSkinTest(image, nail);
  const { list } = findComponents(labels, nail.width);
  const largest = Math.max(...list.map(({ cells }) => cells.length));
  const skin = list.filter(({ cells, label }) => {
    if (cells.length === largest || !cells.some((cell) => depths[cell] === 1)) return false;
    if (reachesIn(cells, depths)) return false;
    const checked = cells.filter((_, index) => index % CELL_STEP === 0);
    const share = checked.filter(isSkinAt).length / checked.length;
    return share >= (innerColors.has(label) ? MIN_SKIN_SHARE_OF_POLISH : MIN_SKIN_SHARE);
  });
  return skin.length === 0 ? labels : fillPatches(labels, nail.width, skin);
}

/**
 * Removes patches along the edge that are not polish but what lies around the nail: skin, its
 * shadow, or whatever is behind the tip. They look like the photo just outside the outline there,
 * which a painted shape does not. The colours beside a patch take its place.
 */
export function removeSkin(image: PixelImage, labeled: Labeled): Labeled {
  const { nails, labels } = labeled;
  const depths = nails.map(depthsOf);
  const innerColors = findInnerColors(labeled, depths);
  const cleaned = nails.map((nail, index) =>
    withoutSkin(
      image,
      nail,
      labels[index] ?? nail.mask,
      depths[index] ?? new Uint16Array(),
      innerColors,
    ),
  );
  return relabel(labeled, cleaned);
}
