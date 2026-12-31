import * as Device from 'expo-device';
import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';

import type { ScreenScaleInput } from './pointsPerMm';

type DeviceScreen = Pick<ScreenScaleInput, 'modelId'> & { screenWidthPoints: number };

function portraitWidth(): number {
  const { width, height } = Dimensions.get('screen');
  return Math.min(width, height);
}

/** What this phone reports about its screen, ready to pass to `pointsPerMm`. */
export function getDeviceScreen(): DeviceScreen {
  return { modelId: Device.modelId, screenWidthPoints: portraitWidth() };
}

function subscribeToDimensions(onChange: () => void): () => void {
  const subscription = Dimensions.addEventListener('change', onChange);
  return () => subscription.remove();
}

/** `getDeviceScreen` for components: follows a folding phone from one screen to the other. */
export function useDeviceScreen(): DeviceScreen {
  const screenWidthPoints = useSyncExternalStore(subscribeToDimensions, portraitWidth);
  return { modelId: Device.modelId, screenWidthPoints };
}
