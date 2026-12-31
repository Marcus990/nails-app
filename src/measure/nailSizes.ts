import { FINGERS, type Finger, type NailSizes } from '@/domain/types';

export const NAIL_SIZE_PRESETS = ['XS', 'S', 'M', 'L'] as const;
export type NailSizePreset = (typeof NAIL_SIZE_PRESETS)[number];

/**
 * Tip widths in millimetres. There is no standard: these follow the chart Sukoshi publishes, which
 * Nuwa Nails matches except for the L pinky. Others, such as 365nails, differ by up to 3 mm on some
 * fingers. Present them as a starting point and suggest that users measure their own nails.
 */
export const nailSizePresets: Readonly<Record<NailSizePreset, Readonly<NailSizes>>> = {
  XS: { thumb: 14, index: 10, middle: 11, ring: 10, pinky: 8 },
  S: { thumb: 15, index: 11, middle: 12, ring: 11, pinky: 9 },
  M: { thumb: 16, index: 12, middle: 13, ring: 12, pinky: 10 },
  L: { thumb: 17, index: 13, middle: 14, ring: 13, pinky: 11 },
};

/** Press-on tips are sold from about 7 to 18 mm wide; the limits add a margin on both sides. */
export const NAIL_WIDTH_LIMITS_MM = { min: 5, max: 22, step: 0.5 } as const;

export type NailWidthProblem = 'invalid' | 'too-small' | 'too-large';

/** The preset with exactly these widths, or undefined for custom sizes. */
export function matchPreset(sizes: NailSizes): NailSizePreset | undefined {
  return NAIL_SIZE_PRESETS.find((preset) =>
    FINGERS.every((finger) => nailSizePresets[preset][finger] === sizes[finger]),
  );
}

export function nailWidthProblem(widthMm: number): NailWidthProblem | undefined {
  if (!Number.isFinite(widthMm)) return 'invalid';
  if (widthMm < NAIL_WIDTH_LIMITS_MM.min) return 'too-small';
  if (widthMm > NAIL_WIDTH_LIMITS_MM.max) return 'too-large';
  return undefined;
}

/** Problems by finger; an empty object means the sizes are usable. */
export function validateNailSizes(sizes: NailSizes): Partial<Record<Finger, NailWidthProblem>> {
  const problems: Partial<Record<Finger, NailWidthProblem>> = {};
  FINGERS.forEach((finger) => {
    const problem = nailWidthProblem(sizes[finger]);
    if (problem) problems[finger] = problem;
  });
  return problems;
}

export type NailSizeInput = {
  widthMm: number;
  /** Nail length divided by its width. */
  aspect: number;
  pointsPerMm: number;
};

/** The size to draw a nail so that it is life-size on screen. */
export function nailSizeInPoints({ widthMm, aspect, pointsPerMm }: NailSizeInput): {
  width: number;
  height: number;
} {
  const width = widthMm * pointsPerMm;
  return { width, height: width * aspect };
}
