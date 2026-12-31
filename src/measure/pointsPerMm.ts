import type { ScreenCalibration } from '@/domain/types';

import { isPlausibleCalibration, isPlausiblePointsPerMm } from './calibration';
import { DEFAULT_SCREEN, IPHONE_SCREENS, type Screen } from './iphoneScreens';

const MM_PER_INCH = 25.4;

/** `measured` by the user, `known` for this phone model, or `estimated`: ask the user to calibrate. */
export type ScaleSource = 'measured' | 'known' | 'estimated';

export type ScreenScale = { pointsPerMm: number; source: ScaleSource };

export type ScreenScaleInput = {
  /** Apple's model identifier, such as `iPhone17,1`. */
  modelId?: string | null;
  /**
   * Current portrait width of the screen in points. Display Zoom changes it, and with it the size of
   * a point. Without it, the standard setting is assumed and `calibration` is not used.
   */
  screenWidthPoints?: number;
  /** Measured by the user. Used only on a screen as wide as the one it was made on. */
  calibration?: ScreenCalibration;
};

function screenPointsPerMm(screen: Screen, widthPoints = screen.widthPoints): number {
  const widthMm = (screen.widthPixels / screen.pixelsPerInch) * MM_PER_INCH;
  return widthPoints / widthMm;
}

function appliesTo(calibration: ScreenCalibration, screenWidthPoints?: number): boolean {
  return isPlausibleCalibration(calibration) && calibration.screenWidthPoints === screenWidthPoints;
}

/** Screen points in one millimetre on this phone, and how far to trust the value. */
export function pointsPerMm(input: ScreenScaleInput = {}): ScreenScale {
  const { modelId, screenWidthPoints, calibration } = input;
  if (calibration && appliesTo(calibration, screenWidthPoints))
    return { pointsPerMm: calibration.pointsPerMm, source: 'measured' };

  const estimate = screenPointsPerMm(DEFAULT_SCREEN);
  const screen =
    modelId && Object.hasOwn(IPHONE_SCREENS, modelId) ? IPHONE_SCREENS[modelId] : undefined;
  if (!screen) return { pointsPerMm: estimate, source: 'estimated' };

  const known = screenPointsPerMm(screen, screenWidthPoints);
  return isPlausiblePointsPerMm(known)
    ? { pointsPerMm: known, source: 'known' }
    : { pointsPerMm: estimate, source: 'estimated' };
}

/** `outdated`: the user measured a screen, but not this one, or not at its current Display Zoom. */
export type CalibrationStatus = ScaleSource | 'outdated';

/** Where the scale of this screen comes from, to explain it and to decide whether to ask for a check. */
export function calibrationStatus(input: ScreenScaleInput): CalibrationStatus {
  const { source } = pointsPerMm(input);
  return input.calibration && source !== 'measured' ? 'outdated' : source;
}
