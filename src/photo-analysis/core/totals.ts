import { UNKNOWN } from './grid';
import type { PaletteColor, PhotoAnalysis } from './types';

export type Totals = Map<number, number>;

export function addTo(totals: Totals, label: number, amount: number): void {
  totals.set(label, (totals.get(label) ?? 0) + amount);
}

/** Cells per label. `UNKNOWN` cells are left out. */
export function countLabels(labels: Uint8Array): Totals {
  const counts: Totals = new Map();
  labels.forEach((label) => {
    if (label !== UNKNOWN) addTo(counts, label, 1);
  });
  return counts;
}

/** Labels by descending total; equal totals keep the lower label first. */
export function byTotal(totals: Totals): number[] {
  return [...totals].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([label]) => label);
}

/** The colours that show on the nails, with how much of the design each one is. */
export function paletteOf(
  colors: PhotoAnalysis['colors'],
  nails: readonly Uint8Array[],
): PaletteColor[] {
  const totals: Totals = new Map();
  nails.forEach((labels) =>
    countLabels(labels).forEach((count, label) => addTo(totals, label, count)),
  );
  const area = [...totals.values()].reduce((sum, count) => sum + count, 0);
  return byTotal(totals).flatMap((label) => {
    const color = colors[label];
    return color ? [{ ...color, share: (totals.get(label) ?? 0) / area }] : [];
  });
}
