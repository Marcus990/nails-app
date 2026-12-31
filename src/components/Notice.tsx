import { StyleSheet, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

export type NoticeProps = {
  message: string;
  /** How to deal with it, such as trying again or dismissing it. */
  action: { label: string; onPress: () => void };
};

/** Tells people about a problem without getting in the way of the rest of the screen. */
export function Notice({ message, action }: NoticeProps) {
  const colors = useTheme();
  return (
    <View style={[styles.notice, { backgroundColor: colors.surfaceStrong }]}>
      <AppText accessibilityRole="alert">{message}</AppText>
      <View style={styles.action}>
        <Button {...action} variant="quiet" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: spacing.xs,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
    borderRadius: radius.md,
  },
  // Lines the text of the quiet button up with the message.
  action: { alignItems: 'flex-start', marginLeft: -spacing.lg },
});
