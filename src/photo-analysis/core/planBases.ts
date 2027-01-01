import type { PaintedRegion, PaintingStep } from './types';

/** A nail and the colour that covers all of it first. */
export type Base = Pick<PaintedRegion, 'frameId' | 'finger' | 'swatchId'>;

/** One step for all base coats, as each is on a nail of its own and they can set together. */
export function planBases(bases: readonly Base[]): PaintingStep {
  return {
    id: 'base',
    regions: bases.map(({ frameId, finger, swatchId }) => ({
      frameId,
      finger,
      swatchId,
      technique: 'base',
      mark: { kind: 'fill' },
      pieceCount: 1,
    })),
  };
}
