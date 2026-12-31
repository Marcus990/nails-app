import { getBrightnessAsync, setBrightnessAsync } from 'expo-brightness';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useIsFocused } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { createBrightnessBoost } from './brightnessBoost';

const KEEP_AWAKE_TAG = 'trace';

/** One for the whole app, so leaving one trace screen and opening another cannot overlap. */
const boost = createBrightnessBoost({ read: getBrightnessAsync, write: setBrightnessAsync });

function subscribeToAppState(onChange: () => void): () => void {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

function isAppPaused(): boolean {
  // `inactive` covers Control Centre, where the user must see and set their own brightness.
  return AppState.currentState === 'background' || AppState.currentState === 'inactive';
}

function ignoreFailure() {
  // Staying awake is a convenience: tracing still works if the phone refuses.
}

/**
 * Keeps the screen awake and at full brightness while it is in front and the app is in use.
 * Returns whether the brightness could not be raised.
 */
export function useTracingLight(): { brightnessFailed: boolean } {
  const focused = useIsFocused();
  const paused = useSyncExternalStore(subscribeToAppState, isAppPaused);
  const [brightnessFailed, setBrightnessFailed] = useState(false);
  const on = focused && !paused;

  useEffect(() => {
    if (!on) return;
    let current = true;
    void boost.raise().then((raised) => {
      if (current) setBrightnessFailed(!raised);
    });
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(ignoreFailure);
    return () => {
      current = false;
      void boost.restore();
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(ignoreFailure);
    };
  }, [on]);

  return { brightnessFailed };
}
