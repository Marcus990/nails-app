import { FINGERS, type Finger, type NailLength } from '@/domain/types';

import { nailAspect, type Size } from './coordinates';

/** Nail widths relative to the thumb, close to common press-on tip sizes. */
const RELATIVE_WIDTHS: Record<Finger, number> = {
  thumb: 1,
  index: 0.8,
  middle: 0.86,
  ring: 0.8,
  pinky: 0.64,
};
/** All distances below are relative to the thumb's width. */
const GAP = 0.14;
const ROW_GAP = 0.2;
/** How much lower the ends of the row sit than its middle, like the fingertips of a flat hand. */
const ARC_DEPTH = 0.22;
/** A set with one or two nails is centred in the row instead of growing to fill it. */
const MIN_ROW_WIDTH = 2.5;
/** More rows than this would no longer read as one hand. */
const MAX_ROWS = 2;

export type NailPosition = Size & { finger: Finger; x: number; y: number };
export type NailSetLayout = Size & {
  positions: NailPosition[];
  /** Space between neighbouring nails in a row. */
  gap: number;
};

function inFingerOrder(fingers: readonly Finger[]): Finger[] {
  return FINGERS.filter((finger) => fingers.includes(finger));
}

/** Width of a row, relative to the thumb's width. */
function relativeRowWidth(row: readonly Finger[]): number {
  return row.reduce((sum, finger) => sum + RELATIVE_WIDTHS[finger], 0) + GAP * (row.length - 1);
}

/** Centres one row in `width`, with the highest tip at the top. `unit` is the thumb's width. */
function placeRow(
  row: readonly Finger[],
  length: NailLength,
  width: number,
  unit: number,
): NailSetLayout {
  let x = (width - relativeRowWidth(row) * unit) / 2;
  const placed = row.map((finger) => {
    const nailWidth = RELATIVE_WIDTHS[finger] * unit;
    const height = nailWidth * nailAspect(length);
    // From -1 at the left end of the full width to 1 at the right end.
    const fromMiddle = ((x + nailWidth / 2) / width) * 2 - 1;
    const cuticle = ARC_DEPTH * unit * fromMiddle ** 2;
    const position = { finger, x, y: cuticle - height, width: nailWidth, height };
    x += nailWidth + GAP * unit;
    return position;
  });

  const top = Math.min(...placed.map(({ y }) => y));
  const positions = placed.map((position) => ({ ...position, y: position.y - top }));
  const height = Math.max(...positions.map((position) => position.y + position.height));
  return { width, height, positions, gap: GAP * unit };
}

/** Places nails side by side in finger order within `width`, lined up along the cuticle. */
export function nailSetLayout(
  fingers: readonly Finger[],
  length: NailLength,
  width: number,
): NailSetLayout {
  const row = inFingerOrder(fingers);
  if (row.length === 0) return { width, height: 0, positions: [], gap: 0 };
  const unit = width / Math.max(MIN_ROW_WIDTH, relativeRowWidth(row));
  return placeRow(row, length, width, unit);
}

/** Splits a row as evenly as possible, with the longer rows first. */
function splitIntoRows(ordered: readonly Finger[], rowCount: number): Finger[][] {
  const rowLength = Math.ceil(ordered.length / rowCount);
  return Array.from({ length: rowCount }, (_, row) =>
    ordered.slice(row * rowLength, (row + 1) * rowLength),
  );
}

/** Stacks rows within `width`, all nails to the same scale. */
function stackRows(
  rows: readonly Finger[][],
  length: NailLength,
  width: number,
  unit: number,
): NailSetLayout {
  let top = 0;
  const positions = rows.flatMap((row) => {
    const placed = placeRow(row, length, width, unit);
    const moved = placed.positions.map((position) => ({ ...position, y: position.y + top }));
    top += placed.height + ROW_GAP * unit;
    return moved;
  });
  return { width, height: top - ROW_GAP * unit, positions, gap: GAP * unit };
}

/**
 * Draws the nails as large as `area` allows and centres them in it, in one row or two. Use it for
 * tall spaces, which a single row would leave mostly empty.
 */
export function fitNailSet(
  fingers: readonly Finger[],
  length: NailLength,
  area: Size,
): NailSetLayout {
  const ordered = inFingerOrder(fingers);
  const rowCounts = Array.from(
    { length: Math.min(MAX_ROWS, ordered.length) },
    (_, index) => index + 1,
  );
  const options = rowCounts.map((rowCount) => {
    const rows = splitIntoRows(ordered, rowCount);
    const width = Math.max(...rows.map(relativeRowWidth));
    const { height } = stackRows(rows, length, width, 1);
    return { rows, width, unit: Math.min(area.width / width, area.height / height) };
  });
  const [first, ...others] = options;
  if (!first) return { ...area, positions: [], gap: 0 };

  const { rows, width, unit } = others.reduce(
    (best, option) => (option.unit > best.unit ? option : best),
    first,
  );
  const stacked = stackRows(rows, length, width * unit, unit);
  const left = (area.width - stacked.width) / 2;
  const top = (area.height - stacked.height) / 2;
  return {
    ...area,
    gap: stacked.gap,
    positions: stacked.positions.map((position) => ({
      ...position,
      x: position.x + left,
      y: position.y + top,
    })),
  };
}
