import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

type EmptyStateAction = { label: string; onPress: () => void };

export type EmptyStateProps = {
  title: string;
  message: string;
  action?: EmptyStateAction;
  /** A second way to fill the screen, shown after `action`. */
  secondaryAction?: EmptyStateAction;
};

/** Says what belongs on an empty screen and, where possible, how to fill it. */
export function EmptyState({ title, message, action, secondaryAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <AppText variant="heading">{title}</AppText>
      <AppText tone="muted">{message}</AppText>
      {(action || secondaryAction) && (
        <View style={styles.actions}>
          {action && <Button {...action} />}
          {secondaryAction && <Button {...secondaryAction} variant="secondary" />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, paddingVertical: spacing.lg },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingTop: spacing.sm },
});
