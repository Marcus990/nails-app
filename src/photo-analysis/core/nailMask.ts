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
 * Rough outlines, only good enough to tell polish from background. The exact outline that the app
 * draws belongs to the nail-art module and clips whatever this module traces.
 */
const OUTLINES: Record<NailShape, Outline> = {
  square: { tipWidth: 1, shoulder: 0.01, roundness: 1 },
  squoval: { tipWidth: 0.7, shoulder: 0.18, roundness: 2 },
  round: { tipWidth: 0, shoulder: 0.5, roundness: 2 },
  almond: { tipWidth: 0, shoulder: 0.85, roundness: 1.8 },
  coffin: { tipWidth: 0.5, shoulder: 1, roundness: 1 },
  stiletto: { tipWidth: 0, shoulder: 1.2, roundness: 1.3 },
};

/** Depth of the curved cuticle, in nail widths. */
const CUTICLE_DEPTH = 0.3;
const FULL_ROUND = 2;

/** Half width of a curve that starts at 0 and reaches 0.5 after `progress` 1. */
function flare(progress: number, roundness: number): number {
  return 0.5 * (1 - (1 - Math.min(1, progress)) ** roundness) ** (1 / roundness);
}

export function createNailMask(shape: NailShape, aspect: number): IsInside {
  const { tipWidth, shoulder, roundness } = OUTLINES[shape];
  return ({ x, y }) => {
    if (y < 0 || y > 1) return false;
    const taper = flare((y * aspect) / shoulder, roundness);
    const tipHalf = tipWidth / 2 + (1 - tipWidth) * taper;
    const cuticleHalf = flare(((1 - y) * aspect) / CUTICLE_DEPTH, FULL_ROUND);
    return Math.abs(x - 0.5) <= Math.min(tipHalf, cuticleHalf);
  };
}
