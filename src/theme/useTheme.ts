import { useColorScheme } from 'react-native';

import { darkColors, lightColors, type ColorTokens } from './tokens';

export type ThemeName = 'light' | 'dark';

const colorsByTheme: Record<ThemeName, ColorTokens> = { light: lightColors, dark: darkColors };

/** The system appearance. Falls back to light when the system reports no preference. */
export function useThemeName(): ThemeName {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

/** Colour tokens for the system appearance. */
export function useTheme(): ColorTokens {
  return colorsByTheme[useThemeName()];
}
