import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { radius, spacing, touchTarget, useTheme, type ColorTokens } from '@/theme';

import { AppText } from './AppText';
import { pressedStyle } from './pressedStyle';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  /** Use `primary` for at most one action per screen: it carries the accent colour. */
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Shows a spinner and ignores presses while work is in progress. */
  loading?: boolean;
};

type ButtonColors = {
  background: keyof ColorTokens | 'transparent';
  border?: keyof ColorTokens;
  label: keyof ColorTokens;
};

const enabledColors: Record<ButtonVariant, ButtonColors> = {
  primary: { background: 'accent', label: 'onAccent' },
  secondary: { background: 'transparent', border: 'text', label: 'text' },
  quiet: { background: 'transparent', label: 'text' },
};

const disabledColors: Record<ButtonVariant, ButtonColors> = {
  primary: { background: 'surfaceStrong', label: 'textMuted' },
  secondary: { background: 'transparent', border: 'border', label: 'textMuted' },
  quiet: { background: 'transparent', label: 'textMuted' },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: ButtonProps) {
  const colors = useTheme();
  const palette = (disabled ? disabledColors : enabledColors)[variant];
  const backgroundColor =
    palette.background === 'transparent' ? 'transparent' : colors[palette.background];
  const borderColor = palette.border ? colors[palette.border] : 'transparent';
  const labelColor = colors[palette.label];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor },
        pressedStyle(pressed),
      ]}
    >
      {loading && <ActivityIndicator color={labelColor} />}
      <AppText variant="label" style={[styles.label, { color: labelColor }]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget.comfortable,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  label: { flexShrink: 1, textAlign: 'center' },
});
