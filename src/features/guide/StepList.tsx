import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { listTools } from '@/domain/labels';
import { stepText } from '@/domain/stepText';
import type { Step, Swatch } from '@/domain/types';
import { radius, spacing, touchTarget, useTheme } from '@/theme';

export type StepListProps = {
  steps: readonly Step[];
  swatches: readonly Swatch[];
  selectedStepId: string | undefined;
  onSelect: (stepId: string) => void;
};

export function StepList({ steps, swatches, selectedStepId, onSelect }: StepListProps) {
  const colors = useTheme();
  return (
    <View style={styles.list}>
      {steps.map((step, index) => {
        const { id, tools } = step;
        const title = stepText(step.title, swatches);
        const selected = id === selectedStepId;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`Step ${index + 1}, ${title}, ${listTools(tools)}`}
            accessibilityHint={
              selected ? 'Shows the finished set' : 'Shows the set painted up to this step'
            }
            accessibilityState={{ selected }}
            onPress={() => onSelect(id)}
            style={({ pressed }) => [
              styles.step,
              (selected || pressed) && { backgroundColor: colors.surfaceStrong },
            ]}
          >
            <AppText variant="label" tone={selected ? 'default' : 'muted'} style={styles.number}>
              {index + 1}
            </AppText>
            <View style={styles.text}>
              <AppText variant="label">{title}</AppText>
              <AppText variant="caption" tone="muted">
                {listTools(tools)}
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const ROW_INSET = spacing.sm;

const styles = StyleSheet.create({
  // Lets the highlight reach past the text, which stays lined up with the rest of the screen.
  list: { marginHorizontal: -ROW_INSET },
  step: {
    minHeight: touchTarget.comfortable,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: ROW_INSET,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  number: { minWidth: spacing.md, fontVariant: ['tabular-nums'] },
  text: { flex: 1 },
});
