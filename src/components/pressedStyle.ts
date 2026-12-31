import type { ViewStyle } from 'react-native';

const PRESSED_OPACITY = 0.7;

/** Shared press feedback, so every control responds in the same way. */
export function pressedStyle(pressed: boolean): ViewStyle | undefined {
  return pressed ? { opacity: PRESSED_OPACITY } : undefined;
}
