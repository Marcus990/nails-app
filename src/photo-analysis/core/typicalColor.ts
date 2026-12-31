import { edgeContrast } from './palette';
import type { SampledNail } from './sampleNail';
import type { Lab } from './types';

type Sample = { nail: SampledNail; cell: number };

function medianOf(values: number[]): number {
  // Typed arrays sort numerically and much faster than plain ones.
  return Float32Array.from(values).sort()[Math.floor(values.length / 2)] ?? 0;
}

/** Keeps the samples that measure at most the median. */
function lowerHalf(samples: Sample[], measure: (sample: Sample) => number): Sample[] {
  const values = samples.map(measure);
  const middle = medianOf(values);
  return samples.filter((_, index) => (values[index] ?? 0) <= middle);
}

/**
 * The colour of a polish as it looks in the bottle. Edges are left out because the camera blends
 * them with the next colour, and the darker half because the sides of a curved nail are in shadow.
 */
export function typicalColor(
  nails: readonly SampledNail[],
  labels: readonly Uint8Array[],
  label: number,
): Lab {
  const samples: Sample[] = [];
  nails.forEach((nail, index) =>
    labels[index]?.forEach((value, cell) => {
      if (value === label) samples.push({ nail, cell });
    }),
  );
  const trusted = samples.filter(({ nail, cell }) => nail.trusted[cell] === 1);
  const flat = lowerHalf(trusted.length > 0 ? trusted : samples, ({ nail, cell }) =>
    edgeContrast(nail, cell),
  );
  const lit = lowerHalf(flat, ({ nail, cell }) => -(nail.lab[cell * 3] ?? 0));
  const channel = (offset: number) =>
    medianOf(lit.map(({ nail, cell }) => nail.lab[cell * 3 + offset] ?? 0));
  return [channel(0), channel(1), channel(2)];
}
