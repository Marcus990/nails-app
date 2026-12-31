import type { ColorTokens } from './tokens';

/** Our tokens under the names React Navigation uses for headers, screens and tab bars. */
export function navigationColors(colors: ColorTokens) {
  return {
    primary: colors.text,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  };
}
