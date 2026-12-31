import * as Device from 'expo-device';
import { Dimensions } from 'react-native';

import type { ScreenScaleInput } from './pointsPerMm';

/** What this phone reports about its screen, ready to pass to `pointsPerMm`. */
export function getDeviceScreen(): Pick<ScreenScaleInput, 'modelId' | 'screenWidthPoints'> {
  const { width, height } = Dimensions.get('screen');
  return { modelId: Device.modelId, screenWidthPoints: Math.min(width, height) };
}
