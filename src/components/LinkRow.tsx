import { Pressable, StyleSheet, View } from 'react-native';

import { spacing, touchTarget, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { pressedStyle } from './pressedStyle';

export type LinkRowProps = {
  title: string;
  /** What is behind the link, in a few words. */
  detail?: string;
  onPress: () => void;
};

/** One line of a menu that leads to another screen. */
export function LinkRow({ title, detail, onPress }: LinkRowProps) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={detail}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: colors.border },
        pressedStyle(pressed),
      ]}
    >
      <View style={styles.text}>
        <AppText variant="label">{title}</AppText>
        {detail && <AppText tone="muted">{detail}</AppText>}
      </View>
      <Icon name="next" color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget.comfortable,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  text: { flex: 1 },
});
