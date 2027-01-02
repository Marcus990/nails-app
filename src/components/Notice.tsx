import { StyleSheet, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

/** Marks a notice apart from a card. */
const EDGE_WIDTH = 3;

export type NoticeProps = {
  message: string;
  /** `problem` is read out by VoiceOver as soon as it appears. */
  tone?: 'info' | 'problem';
  actions?: readonly { label: string; onPress: () => void }[];
};

/** Something worth knowing that does not stop the user, with ways to act on it or dismiss it. */
export function Notice({ message, tone = 'info', actions = [] }: NoticeProps) {
  const colors = useTheme();
  return (
    <View style={[styles.notice, { backgroundColor: colors.surface, borderColor: colors.text }]}>
      <AppText accessibilityRole={tone === 'problem' ? 'alert' : undefined}>{message}</AppText>
      {actions.length > 0 && (
        <View style={styles.actions}>
          {actions.map(({ label, onPress }, index) => (
            <Button
              key={label}
              label={label}
              variant={index === 0 ? 'secondary' : 'quiet'}
              onPress={onPress}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: spacing.sm,
    padding: spacing.md,
    borderLeftWidth: EDGE_WIDTH,
    borderRadius: radius.md,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
