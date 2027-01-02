import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, SwatchDot } from '@/components';
import { listTools } from '@/domain/labels';
import type { Swatch, Tool } from '@/domain/types';
import { spacing, useTheme } from '@/theme';

type StepFactsProps = { swatches: readonly Swatch[]; tools: readonly Tool[] };

/** What to have at hand for a step: its colours and its tools, side by side. */
export function StepFacts({ swatches, tools }: StepFactsProps) {
  const colors = useTheme();
  const toolLabel = tools.length > 1 ? 'Tools' : 'Tool';
  return (
    <View style={[styles.facts, { borderColor: colors.text }]}>
      {swatches.length > 0 && (
        <Fact label={swatches.length > 1 ? 'Colours' : 'Colour'}>
          {swatches.map(({ id, name, hex }) => (
            <View key={id} accessible accessibilityLabel={name} style={styles.swatch}>
              <SwatchDot hex={hex} name={name} />
              <AppText variant="label" style={styles.swatchName}>
                {name}
              </AppText>
            </View>
          ))}
        </Fact>
      )}
      {swatches.length > 0 && <View style={[styles.divider, { backgroundColor: colors.text }]} />}
      <View accessible accessibilityLabel={`${toolLabel}: ${listTools(tools)}`} style={styles.fact}>
        <Fact label={toolLabel}>
          <AppText variant="label">{listTools(tools)}</AppText>
        </Fact>
      </View>
    </View>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.fact}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  facts: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  fact: { flex: 1, gap: spacing.sm },
  divider: { width: 1 },
  swatch: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  swatchName: { flexShrink: 1 },
});
