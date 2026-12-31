import type { Detail } from './types';

export type DetailSettings = {
  /** Colours closer than this `polishDistance` are the same polish. */
  mergeDistance: number;
  /** The same, for colours that fade into each other with no visible edge. */
  fadeDistance: number;
  /** A colour must cover this share of at least one nail. */
  minColorShare: number;
  /** Smaller separate shapes are painted over. Share of the nail. */
  minPieceShare: number;
};

/**
 * White on milky pink measures about 11 and the same polish under two lamps up to about 5, which
 * bounds the useful range of `mergeDistance`.
 */
export const DETAIL_SETTINGS: Record<Detail, DetailSettings> = {
  simple: { mergeDistance: 10, fadeDistance: 26, minColorShare: 0.015, minPieceShare: 0.005 },
  balanced: { mergeDistance: 7, fadeDistance: 20, minColorShare: 0.005, minPieceShare: 0.0015 },
  detailed: { mergeDistance: 5, fadeDistance: 12, minColorShare: 0.002, minPieceShare: 0.0007 },
};
