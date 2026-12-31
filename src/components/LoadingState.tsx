import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { spacing, useTheme } from '@/theme';

export type LoadingStateProps = {
  /** Says what is loading. Read by VoiceOver. */
  label: string;
};

export function LoadingState({ label }: LoadingStateProps) {
  const colors = useTheme();
  return (
    <View style={styles.container}>
      <ActivityIndicator accessibilityLabel={label} color={colors.textMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: spacing.xl },
});
