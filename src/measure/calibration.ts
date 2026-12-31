/**
 * Bank cards are ISO/IEC 7810 ID-1, the same size everywhere. The long side is wider than an iPhone
 * screen, so users match the short side.
 */
export const BANK_CARD_MM = { longSide: 85.6, shortSide: 53.98 } as const;

/**
 * Phones in the screen table are between 6.0 and 6.6 points per millimetre. Display Zoom lowers that
 * to about 4.9. The limits leave room for new phones and still reject a slip of the finger.
 */
export const POINTS_PER_MM_LIMITS = { min: 4.5, max: 7.5 } as const;

export type CalibrationResult =
  { ok: true; pointsPerMm: number } | { ok: false; reason: 'invalid' | 'too-small' | 'too-large' };

export function isPlausiblePointsPerMm(value: number): boolean {
  return value >= POINTS_PER_MM_LIMITS.min && value <= POINTS_PER_MM_LIMITS.max;
}

/** How long to draw the short side of a card, for example as the starting size of the outline. */
export function cardShortSideInPoints(pointsPerMm: number): number {
  return BANK_CARD_MM.shortSide * pointsPerMm;
}

/** Works out the screen scale from the drawn length that matched the short side of a real card. */
export function calibrateFromCard(shortSidePoints: number): CalibrationResult {
  if (!Number.isFinite(shortSidePoints) || shortSidePoints <= 0)
    return { ok: false, reason: 'invalid' };

  const pointsPerMm = shortSidePoints / BANK_CARD_MM.shortSide;
  if (pointsPerMm < POINTS_PER_MM_LIMITS.min) return { ok: false, reason: 'too-small' };
  if (pointsPerMm > POINTS_PER_MM_LIMITS.max) return { ok: false, reason: 'too-large' };
  return { ok: true, pointsPerMm };
}
