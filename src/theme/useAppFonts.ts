import { useFonts } from 'expo-font';

import { fontFiles } from './fonts';

/**
 * Loads the fonts of the app. True once text can be shown. That includes a failure: the phone's
 * own font beats an app that does not open.
 */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(fontFiles);
  return loaded || error !== null;
}
