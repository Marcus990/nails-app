import { StyleSheet, View } from 'react-native';

import { AppText, Card, Icon } from '@/components';
import { spacing, useTheme } from '@/theme';

const TITLE = 'Turn a photo into steps';

export function PhotoEntry({ onPress }: { onPress: () => void }) {
  const colors = useTheme();
  return (
    <Card
      label={TITLE}
      onPress={onPress}
      style={[styles.card, { backgroundColor: colors.surfaceStrong }]}
    >
      <View style={styles.text}>
        <AppText variant="heading" accessibilityRole="text">
          {TITLE}
        </AppText>
        <AppText tone="muted">Pick a nail photo to get its colours and painting steps.</AppText>
      </View>
      <Icon name="next" color={colors.text} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1, gap: spacing.xs },
});
