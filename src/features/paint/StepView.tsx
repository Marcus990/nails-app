import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, ProgressBar, Screen, SwatchDot } from '@/components';
import { toolNames } from '@/domain/labels';
import { stepText } from '@/domain/stepText';
import type { Finger, SavedSet, Step } from '@/domain/types';
import { spacing } from '@/theme';

import { hasMarks, swatchesInStep } from './stepDetails';
import { StepPicture } from './StepPicture';

type StepViewProps = {
  set: SavedSet;
  step: Step;
  onBack: () => void;
  onNext: () => void;
  /** Shown below the instruction, such as the timer. */
  children?: ReactNode;
};

export function StepView({ set, step, onBack, onNext, children }: StepViewProps) {
  const [finger, setFinger] = useState<Finger>();
  const { guide, completedStepIds } = set;
  const total = guide.steps.length;
  const number = guide.steps.indexOf(step) + 1;
  const swatches = swatchesInStep(guide, step.id, finger);

  const trace = () =>
    router.push({
      pathname: '/trace/[setId]',
      params: { setId: set.id, stepId: step.id, ...(finger && { finger }) },
    });

  return (
    <Screen
      scroll
      footer={
        <View style={styles.footer}>
          <View style={styles.back}>
            <Button label="Back" variant="secondary" disabled={number === 1} onPress={onBack} />
          </View>
          <View style={styles.next}>
            <Button label={number === total ? 'Finish' : 'Next'} onPress={onNext} />
          </View>
        </View>
      }
    >
      <View style={styles.group}>
        <AppText variant="label" tone="muted">{`Step ${number} of ${total}`}</AppText>
        <ProgressBar
          label="Painting progress"
          progress={completedStepIds.length / total}
          valueText={`${completedStepIds.length} of ${total} steps done`}
        />
        <AppText variant="title">{stepText(step.title, guide.swatches)}</AppText>
      </View>

      <StepPicture guide={guide} step={step} finger={finger} onChangeFinger={setFinger} />

      <View style={styles.group}>
        {swatches.length > 0 && (
          <View style={styles.swatches}>
            {swatches.map(({ id, name, hex }) => (
              <View key={id} accessible accessibilityLabel={name} style={styles.swatch}>
                <SwatchDot hex={hex} name={name} />
                <AppText variant="label" style={styles.swatchName}>
                  {name}
                </AppText>
              </View>
            ))}
          </View>
        )}
        <AppText variant="label" tone="muted">{`Tool: ${toolNames[step.tool]}`}</AppText>
        <AppText>{stepText(step.instruction, guide.swatches)}</AppText>
        {step.tip && <AppText tone="muted">{`Tip: ${stepText(step.tip, guide.swatches)}`}</AppText>}
      </View>

      {children}

      {hasMarks(guide, step.id) && (
        <Button label="Trace this step" variant="secondary" onPress={trace} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: spacing.sm },
  swatch: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, maxWidth: '100%' },
  swatchName: { flexShrink: 1 },
  footer: { flexDirection: 'row', gap: spacing.sm },
  back: { flex: 1 },
  next: { flex: 2 },
});
