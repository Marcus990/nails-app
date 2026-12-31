import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';

export type ScreenTitleProps = { title: string; action?: ReactNode };

/** The title row shared by `Screen` and `ListScreen`. */
export function ScreenTitle({ title, action }: ScreenTitleProps) {
  return (
    <View style={styles.row}>
      <AppText variant="display" style={styles.title}>
        {title}
      </AppText>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  title: { flex: 1 },
});
