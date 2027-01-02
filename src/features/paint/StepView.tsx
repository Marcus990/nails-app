import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, ButtonRow, ProgressBar, Screen } from '@/components';
import { stepText } from '@/domain/stepText';
import type { Finger, SavedSet, Step } from '@/domain/types';
import { spacing } from '@/theme';

import { hasMarks, swatchesInStep } from './stepDetails';
import { StepFacts } from './StepFacts';
import { StepNumeral } from './StepNumeral';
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
        <ButtonRow widenLast>
          <Button label="Back" variant="secondary" disabled={number === 1} onPress={onBack} />
          <Button label={number === total ? 'Finish' : 'Next'} onPress={onNext} />
        </ButtonRow>
      }
      sheet={
        <>
          <AppText variant="title">{stepText(step.title, guide.swatches)}</AppText>
          <StepFacts swatches={swatches} tools={step.tools} />
          <AppText>{stepText(step.instruction, guide.swatches)}</AppText>
          {step.tip && (
            <AppText tone="muted">{`Tip: ${stepText(step.tip, guide.swatches)}`}</AppText>
          )}
          {children}
          {hasMarks(guide, step.id) && (
            <Button label="Trace this step" variant="secondary" onPress={trace} />
          )}
        </>
      }
    >
      <StepNumeral number={number} />
      <View style={styles.progress}>
        <AppText variant="label">{`Step ${number} of ${total}`}</AppText>
        <ProgressBar
          label="Painting progress"
          progress={completedStepIds.length / total}
          valueText={`${completedStepIds.length} of ${total} steps done`}
        />
      </View>
      <StepPicture guide={guide} step={step} finger={finger} onChangeFinger={setFinger} />
    </Screen>
  );
}

const styles = StyleSheet.create({ progress: { gap: spacing.sm } });
