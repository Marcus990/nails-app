import { isPlausiblePointsPerMm } from './calibration';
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
   * a point. Leave it out to assume the standard setting.
   */
  screenWidthPoints?: number;
  /** Points per millimetre measured by the user. Ignored when it is not plausible. */
  calibrated?: number;
};

function screenPointsPerMm(screen: Screen, widthPoints = screen.widthPoints): number {
  const widthMm = (screen.widthPixels / screen.pixelsPerInch) * MM_PER_INCH;
  return widthPoints / widthMm;
}

/** Screen points in one millimetre on this phone, and how far to trust the value. */
export function pointsPerMm(input: ScreenScaleInput = {}): ScreenScale {
  const { modelId, screenWidthPoints, calibrated } = input;
  if (calibrated !== undefined && isPlausiblePointsPerMm(calibrated))
    return { pointsPerMm: calibrated, source: 'measured' };

  const estimate = screenPointsPerMm(DEFAULT_SCREEN);
  const screen =
    modelId && Object.hasOwn(IPHONE_SCREENS, modelId) ? IPHONE_SCREENS[modelId] : undefined;
  if (!screen) return { pointsPerMm: estimate, source: 'estimated' };

  const known = screenPointsPerMm(screen, screenWidthPoints);
  return isPlausiblePointsPerMm(known)
    ? { pointsPerMm: known, source: 'known' }
    : { pointsPerMm: estimate, source: 'estimated' };
}
