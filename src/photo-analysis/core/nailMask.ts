import type { NailShape } from '@/domain/types';
import type { IsInside } from './types';

type Outline = {
  /** Width of the free edge, in nail widths. */
  tipWidth: number;
  /** Distance from the tip to where the nail reaches full width, in nail widths. */
  shoulder: number;
  /** 1 tapers in a straight line; higher values bulge outwards. */
  roundness: number;
};

/**
 * Approximations of the outlines in `nail-art/geometry`, only good enough to tell polish from
 * background. The exact outline clips whatever this module traces. The values were fitted
 * to those outlines at every length, and a test keeps the two close.
 */
const OUTLINES: Record<NailShape, Outline> = {
  square: { tipWidth: 0.2, shoulder: 0.05, roundness: 2.2 },
  squoval: { tipWidth: 0.15, shoulder: 0.2, roundness: 2.1 },
  round: { tipWidth: 0, shoulder: 0.55, roundness: 2.1 },
  almond: { tipWidth: 0, shoulder: 1, roundness: 1.6 },
  coffin: { tipWidth: 0.5, shoulder: 1.2, roundness: 1.2 },
  stiletto: { tipWidth: 0, shoulder: 1.15, roundness: 1.2 },
};

/** Depth of the curved cuticle, in nail widths. */
const CUTICLE_DEPTH = 0.5;
const FULL_ROUND = 2;

/** Half width of a curve that starts at 0 and reaches 0.5 after `progress` 1. */
function flare(progress: number, roundness: number): number {
  return 0.5 * (1 - (1 - Math.min(1, progress)) ** roundness) ** (1 / roundness);
}

export function createNailMask(shape: NailShape, aspect: number): IsInside {
  const { tipWidth, shoulder, roundness } = OUTLINES[shape];
  // On a short nail the tip only reaches down to where the cuticle starts to curve.
  const reach = Math.min(shoulder, Math.max(CUTICLE_DEPTH, aspect - CUTICLE_DEPTH));
  return ({ x, y }) => {
    if (y < 0 || y > 1) return false;
    const taper = flare((y * aspect) / reach, roundness);
    const tipHalf = tipWidth / 2 + (1 - tipWidth) * taper;
    const cuticleHalf = flare(((1 - y) * aspect) / CUTICLE_DEPTH, FULL_ROUND);
    return Math.abs(x - 0.5) <= Math.min(tipHalf, cuticleHalf);
  };
}
