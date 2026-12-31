import type { SampledNail } from './sampleNail';

/** Nails with a colour label per cell. */
export type Labeled = { nails: readonly SampledNail[]; labels: readonly Uint8Array[] };

/**
 * Gives cells other colour labels. Stops trusting those that changed, as the photo shows something
 * else there than the polish they now stand for.
 */
export function relabel({ nails, labels }: Labeled, changed: readonly Uint8Array[]): Labeled {
  return {
    labels: changed,
    nails: nails.map((nail, index) => {
      const [before, after] = [labels[index], changed[index]];
      return {
        ...nail,
        trusted: nail.trusted.map((value, cell) => (before?.[cell] === after?.[cell] ? value : 0)),
      };
    }),
  };
}
