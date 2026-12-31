import { polishDistance } from './color';
import { findComponents, forEachNeighbor, UNKNOWN, type Component, type Components } from './grid';
import type { Lab } from './types';

type GapOptions = {
  /** How unlike the removed colour a label is. Labels with a lower value grow further. */
  differenceOf: (label: number) => number;
  /** Used for a gap that is the background of the shapes in it. */
  background: number;
};

/** Below this, colours look the same, so growing further would not make a visible difference. */
const MIN_DIFFERENCE = 1;

/** Visits the cells of a gap from the given ones outwards, with the number of steps to each. */
function walkInside(
  isGap: Uint8Array,
  width: number,
  starts: readonly number[],
  visit: (cell: number, steps: number) => void,
): void {
  const steps = new Map(starts.map((cell) => [cell, 1]));
  // The map grows while it is walked, in the order in which cells are reached.
  steps.forEach((count, cell) => {
    visit(cell, count);
    forEachNeighbor(cell, width, isGap.length, (neighbor) => {
      if (isGap[neighbor] === 1 && !steps.has(neighbor)) steps.set(neighbor, count + 1);
    });
  });
}

/** The gap's cells beside each shape around it. A cell counts once for each side they share. */
type Edges = ReadonlyMap<Component, readonly number[]>;

function edgesOf(gap: Component, shapes: Components, width: number): Edges {
  const edges = new Map<Component, number[]>();
  gap.cells.forEach((cell) =>
    forEachNeighbor(cell, width, shapes.ids.length, (neighbor) => {
      const shape = shapes.list[shapes.ids[neighbor] ?? -1];
      if (!shape) return;
      const edge = edges.get(shape);
      if (edge) edge.push(cell);
      else edges.set(shape, [cell]);
    }),
  );
  return edges;
}

/**
 * Shares a gap among the shapes around it. Each grows further the more it looks like the removed
 * colour, and the more of the edge it covers.
 */
function growInto(
  result: Uint8Array,
  edges: Edges,
  isGap: Uint8Array,
  width: number,
  differenceOf: GapOptions['differenceOf'],
): void {
  const best = new Map<number, number>();
  edges.forEach((edge, { label }) => {
    // Squared, so that a clearly different colour hardly grows at all.
    const difference = Math.max(differenceOf(label), MIN_DIFFERENCE) ** 2;
    // A shape along most of the edge probably lies under the gap. A dot that touches it does not.
    const cost = difference / edge.length;
    walkInside(isGap, width, edge, (cell, steps) => {
      const total = steps * cost;
      if (total >= (best.get(cell) ?? Infinity)) return;
      best.set(cell, total);
      result[cell] = label;
    });
  });
}

/**
 * Paints over every cell with the label `removed`. The shapes around a patch take it over. A gap
 * larger than all the shapes it touches together is their background instead, so it is repainted
 * in one colour and the shapes keep their size.
 */
function fillGaps(
  labels: Uint8Array,
  width: number,
  removed: number,
  { differenceOf, background }: GapOptions,
): Uint8Array {
  const result = labels.slice();
  const isGap = labels.map((label) => (label === removed ? 1 : 0));
  const gaps = findComponents(
    labels.map((label) => (label === removed ? label : UNKNOWN)),
    width,
  );
  const shapes = findComponents(
    labels.map((label) => (label === removed ? UNKNOWN : label)),
    width,
  );

  gaps.list.forEach((gap) => {
    const edges = edgesOf(gap, shapes, width);
    const shapeArea = [...edges.keys()].reduce((sum, { cells }) => sum + cells.length, 0);
    if (gap.cells.length > shapeArea) gap.cells.forEach((cell) => (result[cell] = background));
    else growInto(result, edges, isGap, width, differenceOf);
  });
  return result;
}

/**
 * Removes a colour that is not polish from every nail. The colours around it grow into the gap.
 * Where it was the background, the most similar of the `others` replaces it. Without others there
 * is nothing to put in its place, so the result is undefined.
 */
export function removeLabel(
  nails: readonly { labels: Uint8Array; width: number }[],
  colors: readonly Lab[],
  removed: number,
  others: readonly number[],
): Uint8Array[] | undefined {
  const differenceOf = (label: number) => {
    const [first, second] = [colors[removed], colors[label]];
    return first && second ? polishDistance(first, second) : Infinity;
  };
  const [background] = [...others].sort((a, b) => differenceOf(a) - differenceOf(b));
  if (background === undefined) return undefined;
  return nails.map(({ labels, width }) =>
    fillGaps(labels, width, removed, { differenceOf, background }),
  );
}

/** Marks cells that are about to be filled. No design has this many colours. */
const PATCH = UNKNOWN - 1;

/** Lets the shapes around some cells take them over, whatever colour the cells had. */
export function fillPatches(
  labels: Uint8Array,
  width: number,
  patches: readonly Component[],
): Uint8Array {
  const marked = labels.slice();
  patches.forEach(({ cells }) => cells.forEach((cell) => (marked[cell] = PATCH)));
  const { list } = findComponents(labels, width);
  const largest = list
    .filter(({ cells }) => marked[cells[0] ?? 0] !== PATCH)
    .reduce<Component | undefined>(
      (best, shape) => (best && best.cells.length >= shape.cells.length ? best : shape),
      undefined,
    );
  if (!largest) return labels;
  const isAsLikely = () => MIN_DIFFERENCE;
  return fillGaps(marked, width, PATCH, { differenceOf: isAsLikely, background: largest.label });
}
