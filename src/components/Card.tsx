import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, touchTarget, useTheme } from '@/theme';

import { pressedStyle } from './pressedStyle';

type CardBaseProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

type StaticCardProps = CardBaseProps & { onPress?: undefined; label?: undefined };

type PressableCardProps = CardBaseProps & {
  onPress: () => void;
  /** Read by VoiceOver in place of the card's contents, which become one element. */
  label: string;
};

export type CardProps = StaticCardProps | PressableCardProps;

/** A raised surface for one item. Don't put a card inside another card. */
export function Card({ children, style, onPress, label }: CardProps) {
  const colors = useTheme();
  const surface = { backgroundColor: colors.surface, borderColor: colors.border };

  if (!onPress) {
    return <View style={[styles.card, surface, style]}>{children}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.card, surface, style, pressedStyle(pressed)]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touchTarget.minimum,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
  },
});
