import type { ScreenCalibration } from '@/domain/types';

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
  | { ok: true; calibration: ScreenCalibration }
  | { ok: false; reason: 'invalid' | 'too-small' | 'too-large' };

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function isPlausiblePointsPerMm(value: number): boolean {
  return value >= POINTS_PER_MM_LIMITS.min && value <= POINTS_PER_MM_LIMITS.max;
}

/** Whether a calibration could be real, whichever screen it was made on. */
export function isPlausibleCalibration(calibration: ScreenCalibration): boolean {
  const { pointsPerMm, screenWidthPoints } = calibration;
  return isPlausiblePointsPerMm(pointsPerMm) && isPositive(screenWidthPoints);
}

/** How long to draw the short side of a card, for example as the starting size of the outline. */
export function cardShortSideInPoints(pointsPerMm: number): number {
  return BANK_CARD_MM.shortSide * pointsPerMm;
}

export type CardMeasurement = {
  /** The drawn length that matched the short side of a real card. */
  shortSidePoints: number;
  /** Current portrait width of the screen, from `getDeviceScreen`. */
  screenWidthPoints: number;
};

/** Works out the scale of the current screen from a bank card held against it. */
export function calibrateFromCard({
  shortSidePoints,
  screenWidthPoints,
}: CardMeasurement): CalibrationResult {
  if (!isPositive(shortSidePoints) || !isPositive(screenWidthPoints))
    return { ok: false, reason: 'invalid' };

  const pointsPerMm = shortSidePoints / BANK_CARD_MM.shortSide;
  if (pointsPerMm < POINTS_PER_MM_LIMITS.min) return { ok: false, reason: 'too-small' };
  if (pointsPerMm > POINTS_PER_MM_LIMITS.max) return { ok: false, reason: 'too-large' };
  return { ok: true, calibration: { pointsPerMm, screenWidthPoints } };
}
