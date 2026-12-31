import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { spacing, useTheme } from '@/theme';

export type LoadingStateProps = {
  /** What is loading, such as "Loading your sets". Read by VoiceOver. */
  label: string;
};

/** Fills the space of content that is on its way. */
export function LoadingState({ label }: LoadingStateProps) {
  const colors = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={styles.container}
    >
      <ActivityIndicator color={colors.textMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: spacing.xxl },
});
