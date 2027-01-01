import { traceContour } from './contours';
import { findComponents, forEachNeighbor, UNKNOWN } from './grid';
import { planBases, type Base } from './planBases';
import { measureShape } from './shapeFeatures';
import { chooseTechnique } from './techniques';
import { addTo, byTotal, countLabels, paletteOf, type Totals } from './totals';
import type {
  AnalyzedNail,
  PaintedRegion,
  PaintingStep,
  PhotoAnalysis,
  TracedAnalysis,
} from './types';

/** A later shape is painted on top of the region that makes up this share of its surroundings. */
const MIN_SURROUND = 0.6;

/** The cells to paint for one colour: where it shows, plus where later colours sit on top of it. */
function paintedCells(
  { labels, gridWidth }: AnalyzedNail,
  label: number,
  isLater: (label: number) => boolean,
): Uint8Array {
  const filled = labels.map((value) => (value === label ? 1 : 0));
  const later = labels.map((value) => (value !== UNKNOWN && isLater(value) ? 1 : UNKNOWN));
  findComponents(later, gridWidth).list.forEach(({ cells }) => {
    let contact = 0;
    let ownContact = 0;
    cells.forEach((cell) =>
      forEachNeighbor(cell, gridWidth, labels.length, (neighbor) => {
        const other = labels[neighbor] ?? UNKNOWN;
        if (other === UNKNOWN || later[neighbor] === 1) return;
        contact++;
        if (other === label) ownContact++;
      }),
    );
    if (contact === 0 || ownContact / contact < MIN_SURROUND) return;
    cells.forEach((cell) => (filled[cell] = 1));
  });
  return filled;
}

/** A nail with its base coat, which is never "on top" even where other nails use it as decoration. */
type CoatedNail = { nail: AnalyzedNail; base: number };

function planDecoration(
  nail: AnalyzedNail,
  label: number,
  swatchId: string,
  isLater: (label: number) => boolean,
): PaintedRegion | undefined {
  const mask = nail.labels.map((value) => (value === UNKNOWN ? 0 : 1));
  const filled = paintedCells(nail, label, isLater);
  const loops = traceContour(filled, mask, nail.gridWidth);
  if (loops.length === 0) return undefined;
  const features = measureShape(filled, mask, nail.gridWidth);
  return {
    frameId: nail.frameId,
    finger: nail.finger,
    swatchId,
    technique: chooseTechnique(features),
    mark: { kind: 'contour', loops },
    pieceCount: features.pieceCount,
  };
}

/** Base coats first, then each other colour from the largest to the smallest painted area. */
export function planSteps(
  colors: PhotoAnalysis['colors'],
  nails: readonly AnalyzedNail[],
): PaintingStep[] {
  const idOf = (label: number) => colors[label]?.id ?? '';
  const bases: Base[] = [];
  const totals: Totals = new Map();
  const nailsByColor = new Map<number, CoatedNail[]>();
  nails.forEach((nail) => {
    const counts = countLabels(nail.labels);
    const [base = UNKNOWN, ...others] = byTotal(counts);
    bases.push({ frameId: nail.frameId, finger: nail.finger, swatchId: idOf(base) });
    others.forEach((label) => {
      addTo(totals, label, counts.get(label) ?? 0);
      nailsByColor.set(label, [...(nailsByColor.get(label) ?? []), { nail, base }]);
    });
  });

  const order = byTotal(totals);
  const details = order.flatMap((label, position): PaintingStep[] => {
    const later = new Set(order.slice(position + 1));
    const swatchId = idOf(label);
    const regions = (nailsByColor.get(label) ?? []).flatMap(({ nail, base }) => {
      const isLater = (other: number) => other !== base && later.has(other);
      return planDecoration(nail, label, swatchId, isLater) ?? [];
    });
    return regions.length > 0 ? [{ id: `${swatchId}-1`, regions }] : [];
  });
  return [planBases(bases), ...details];
}

/** Derives everything that depends on the labels, so edits only have to change labels. */
export function assembleAnalysis(
  colors: PhotoAnalysis['colors'],
  nails: AnalyzedNail[],
): TracedAnalysis {
  const palette = paletteOf(
    colors,
    nails.map(({ labels }) => labels),
  );
  return { source: 'traced', colors, palette, nails, steps: planSteps(colors, nails) };
}
