import { traceContour } from './contours';
import { findComponents, forEachNeighbor, UNKNOWN } from './grid';
import { measureShape } from './shapeFeatures';
import { chooseTechnique, techniqueRank } from './techniques';
import type { AnalyzedNail, PaintedRegion, PaintingStep, PhotoAnalysis, Technique } from './types';

/** A later shape is painted on top of the region that makes up this share of its surroundings. */
const MIN_SURROUND = 0.6;

function countLabels(labels: Uint8Array): Map<number, number> {
  const counts = new Map<number, number>();
  labels.forEach((label) => {
    if (label !== UNKNOWN) counts.set(label, (counts.get(label) ?? 0) + 1);
  });
  return counts;
}

/** Labels by descending total; equal totals keep the lower label first. */
function byTotal(totals: Map<number, number>): number[] {
  return [...totals].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([label]) => label);
}

function addTo(totals: Map<number, number>, label: number, amount: number): void {
  totals.set(label, (totals.get(label) ?? 0) + amount);
}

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

type Decoration = { technique: Technique; region: PaintedRegion };

function planDecoration(
  nail: AnalyzedNail,
  label: number,
  isLater: (label: number) => boolean,
): Decoration | undefined {
  const mask = nail.labels.map((value) => (value === UNKNOWN ? 0 : 1));
  const filled = paintedCells(nail, label, isLater);
  const loops = traceContour(filled, mask, nail.gridWidth);
  if (loops.length === 0) return undefined;
  const features = measureShape(filled, mask, nail.gridWidth);
  return {
    technique: chooseTechnique(features),
    region: {
      frameId: nail.frameId,
      finger: nail.finger,
      mark: { kind: 'contour', loops },
      pieceCount: features.pieceCount,
    },
  };
}

/** One step for each technique a colour needs, as each uses a different tool. */
function planColor(
  nails: CoatedNail[],
  swatchId: string,
  label: number,
  isLater: (label: number) => boolean,
): PaintingStep[] {
  const steps = new Map<Technique, PaintingStep>();
  nails.forEach(({ nail, base }) => {
    const decoration = planDecoration(nail, label, (other) => other !== base && isLater(other));
    if (!decoration) return;
    const { technique, region } = decoration;
    const step = steps.get(technique);
    if (step) step.regions.push(region);
    else
      steps.set(technique, {
        id: `${swatchId}-${technique}`,
        swatchId,
        technique,
        regions: [region],
      });
  });
  return [...steps.values()].sort(
    (a, b) => techniqueRank(a.technique) - techniqueRank(b.technique),
  );
}

/** Base coats first, then each other colour from the largest to the smallest painted area. */
export function planSteps(
  colors: PhotoAnalysis['colors'],
  nails: readonly AnalyzedNail[],
): PaintingStep[] {
  const baseTotals = new Map<number, number>();
  const otherTotals = new Map<number, number>();
  const nailsByBase = new Map<number, CoatedNail[]>();
  const nailsByColor = new Map<number, CoatedNail[]>();
  nails.forEach((nail) => {
    const counts = countLabels(nail.labels);
    const ranked = byTotal(counts);
    const base = ranked[0] ?? UNKNOWN;
    ranked.forEach((label) => {
      const isBase = label === base;
      addTo(isBase ? baseTotals : otherTotals, label, counts.get(label) ?? 0);
      const group = isBase ? nailsByBase : nailsByColor;
      group.set(label, [...(group.get(label) ?? []), { nail, base }]);
    });
  });

  const idOf = (label: number) => colors[label]?.id ?? '';
  const bases = byTotal(baseTotals).map((label): PaintingStep => ({
    id: `${idOf(label)}-base`,
    swatchId: idOf(label),
    technique: 'base',
    regions: (nailsByBase.get(label) ?? []).map(({ nail }) => ({
      frameId: nail.frameId,
      finger: nail.finger,
      mark: { kind: 'fill' },
      pieceCount: 1,
    })),
  }));

  const order = byTotal(otherTotals);
  const others = order.flatMap((label, position) => {
    const later = new Set(order.slice(position + 1));
    return planColor(nailsByColor.get(label) ?? [], idOf(label), label, (other) =>
      later.has(other),
    );
  });
  return [...bases, ...others];
}

/** Derives everything that depends on the labels, so edits only have to change labels. */
export function assembleAnalysis(
  colors: PhotoAnalysis['colors'],
  nails: AnalyzedNail[],
): PhotoAnalysis {
  const totals = new Map<number, number>();
  nails.forEach(({ labels }) =>
    countLabels(labels).forEach((count, label) => addTo(totals, label, count)),
  );
  const area = [...totals.values()].reduce((sum, count) => sum + count, 0);
  const palette = byTotal(totals).flatMap((label) => {
    const color = colors[label];
    return color ? [{ ...color, share: (totals.get(label) ?? 0) / area }] : [];
  });
  return { colors, palette, nails, steps: planSteps(colors, nails) };
}
