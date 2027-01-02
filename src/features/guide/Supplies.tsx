import { StyleSheet, View } from 'react-native';

import { AppText, SwatchDot } from '@/components';
import { listTools, toolsForSteps } from '@/domain/labels';
import type { Step, Swatch } from '@/domain/types';
import { spacing } from '@/theme';

const SWATCH_SIZE = 36;

export function ColoursNeeded({ swatches }: { swatches: readonly Swatch[] }) {
  return (
    <View style={styles.section}>
      <AppText variant="heading">Colours</AppText>
      <View style={styles.swatches}>
        {swatches.map(({ id, name, hex }) => (
          <View key={id} accessible accessibilityLabel={name} style={styles.swatch}>
            <SwatchDot hex={hex} name={name} size={SWATCH_SIZE} />
            <AppText style={styles.swatchName}>{name}</AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

export function ToolsNeeded({ steps }: { steps: readonly Step[] }) {
  return (
    <View style={styles.section}>
      <AppText variant="heading">Tools</AppText>
      <AppText>{listTools(toolsForSteps(steps))}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: spacing.sm },
  swatch: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, maxWidth: '100%' },
  swatchName: { flexShrink: 1 },
});
