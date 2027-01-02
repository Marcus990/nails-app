import { Text, type TextProps } from 'react-native';

import { typography, useTheme, type ColorTokens } from '@/theme';

export type TextVariant = keyof typeof typography;
export type TextTone = 'default' | 'muted' | 'accent' | 'onAccent';

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  tone?: TextTone;
};

const toneColors: Record<TextTone, keyof ColorTokens> = {
  default: 'text',
  muted: 'textMuted',
  accent: 'accent',
  onAccent: 'onAccent',
};

/** Variants that VoiceOver users can jump between with the headings rotor. */
const headingVariants: ReadonlySet<TextVariant> = new Set(['display', 'title', 'heading']);

/**
 * Titles start out large, so like the titles of iOS they grow less than body text. Otherwise a long
 * word no longer fits on a line and is broken in the middle.
 */
const LARGEST_TITLE_SCALE = 1.6;
const titleVariants: ReadonlySet<TextVariant> = new Set(['display', 'title', 'name']);

export function AppText({
  variant = 'body',
  tone = 'default',
  style,
  accessibilityRole = headingVariants.has(variant) ? 'header' : undefined,
  ...textProps
}: AppTextProps) {
  const colors = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={titleVariants.has(variant) ? LARGEST_TITLE_SCALE : undefined}
      {...textProps}
      accessibilityRole={accessibilityRole}
      style={[typography[variant], { color: colors[toneColors[tone]] }, style]}
    />
  );
}
