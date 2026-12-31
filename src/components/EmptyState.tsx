import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

export type EmptyStateProps = {
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
};

/** Says what belongs on an empty screen and, where possible, how to fill it. */
export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <AppText variant="heading">{title}</AppText>
      <AppText tone="muted">{message}</AppText>
      {action && (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, paddingVertical: spacing.lg },
  action: { alignItems: 'flex-start', paddingTop: spacing.sm },
});
