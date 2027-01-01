import { loopLength, smoothLoop, traceLoops } from './contours';
import { findComponents, forEachNeighbor, UNKNOWN } from './grid';

/** Depth of the strip along the free edge that a french tip has to cover, in nail widths. */
const TIP_BAND = 0.1;
/** A circle measures 1 and a square 0.79. */
const MIN_DOT_COMPACTNESS = 0.8;
/** Larger circles, in nail widths, are painted with a brush. */
export const MAX_DOT_RADIUS = 0.16;
/** A strip four times as long as it is wide measures about 0.5. */
const MAX_LINE_COMPACTNESS = 0.5;
/** Wider strips, in nail widths, are painted with the polish brush. */
export const MAX_LINE_THICKNESS = 0.13;

/** A line is about equally thick all along. Petals and stars are much thicker in the middle. */
const MAX_LINE_BULGE = 2;

/** Measurements of one colour on one nail. Shares run 0-1; lengths are in nail widths. */
export type ShapeFeatures = {
  /** Share of the nail that is covered. */
  areaShare: number;
  pieceCount: number;
  /** Share of the pieces that are small and round. */
  dotShare: number;
  /** Share of the painted area that is long and thin. */
  lineShare: number;
  /** Share of the free edge that is covered. */
  tipCoverage: number;
  /** Share of the painted area in the half of the nail nearest the tip. */
  tipHalfShare: number;
};

/** Steps from each filled cell to the nearest cell outside the shape; 0 outside it. */
function measureDepths(filled: Uint8Array, width: number): Uint16Array {
  const depths = new Uint16Array(filled.length);
  const queue: number[] = [];
  filled.forEach((value, cell) => {
    if (value !== 1) queue.push(cell);
  });
  for (let next = 0; next < queue.length; next++) {
    const cell = queue[next] ?? 0;
    forEachNeighbor(cell, width, filled.length, (neighbor) => {
      if (filled[neighbor] !== 1 || depths[neighbor] !== 0) return;
      depths[neighbor] = (depths[cell] ?? 0) + 1;
      queue.push(neighbor);
    });
  }
  return depths;
}

export function measureShape(filled: Uint8Array, mask: Uint8Array, width: number): ShapeFeatures {
  const height = filled.length / width;
  const firstRow = Math.floor(mask.indexOf(1) / width);
  const tipEnd = firstRow + TIP_BAND * width;
  let nailArea = 0;
  let paintedArea = 0;
  let tipArea = 0;
  let paintedTipArea = 0;
  let paintedTipHalf = 0;
  mask.forEach((inside, cell) => {
    if (inside !== 1) return;
    const row = Math.floor(cell / width);
    const painted = filled[cell] ?? 0;
    nailArea++;
    paintedArea += painted;
    if (row < height / 2) paintedTipHalf += painted;
    if (row >= tipEnd) return;
    tipArea++;
    paintedTipArea += painted;
  });

  const components = findComponents(
    filled.map((value) => (value === 1 ? 1 : UNKNOWN)),
    width,
  );
  const outlines = components.list.map(() => 0);
  traceLoops(filled, width).forEach(({ cell, points }) => {
    const id = components.ids[cell] ?? 0;
    outlines[id] = (outlines[id] ?? 0) + loopLength(smoothLoop(points));
  });

  const depths = measureDepths(filled, width);
  let dots = 0;
  let lineArea = 0;
  components.list.forEach(({ cells }, id) => {
    const area = cells.length;
    const outline = outlines[id] ?? 0;
    const compactness = (4 * Math.PI * area) / outline ** 2;
    const radius = Math.sqrt(area / Math.PI) / width;
    const thickness = (2 * area) / outline / width;
    if (compactness >= MIN_DOT_COMPACTNESS && radius <= MAX_DOT_RADIUS) dots++;
    const deepest = cells.reduce((depth, cell) => Math.max(depth, depths[cell] ?? 0), 0);
    const bulge = (2 * deepest) / width / thickness;
    const isThin = compactness <= MAX_LINE_COMPACTNESS && thickness <= MAX_LINE_THICKNESS;
    if (isThin && bulge <= MAX_LINE_BULGE) lineArea += area;
  });

  return {
    areaShare: paintedArea / nailArea,
    pieceCount: components.list.length,
    dotShare: dots / components.list.length,
    lineShare: lineArea / paintedArea,
    tipCoverage: paintedTipArea / tipArea,
    tipHalfShare: paintedTipHalf / paintedArea,
  };
}
