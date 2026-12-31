import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useCallback, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components';
import { stepText } from '@/domain/stepText';
import type { PolishSystem, SavedSet } from '@/domain/types';
import { useLibrary } from '@/library';
import { spacing } from '@/theme';

import { FinishedView } from './FinishedView';
import { TIMER_PRESETS } from './settingTimer';
import { SettingTimerCard } from './SettingTimerCard';
import { firstUnfinishedStep } from './stepDetails';
import { StepView } from './StepView';
import { useSettingTimer } from './useSettingTimer';

type PaintStepsProps = { set: SavedSet; polishSystem: PolishSystem };

/** Walks through the steps of a set, starting at the first unfinished one. */
export function PaintSteps({ set, polishSystem }: PaintStepsProps) {
  const { completeStep } = useLibrary();
  const { steps } = set.guide;
  /** Index of the step on screen. One past the last step is the finished screen. */
  const [position, setPosition] = useState(() => firstUnfinishedStep(set));
  const step = steps[position];

  const preset = TIMER_PRESETS[polishSystem];
  const announceDone = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    AccessibilityInfo.announceForAccessibility(preset.doneMessage);
  }, [preset]);
  const timer = useSettingTimer({ preset, onFinish: announceDone });

  const moveTo = (next: number) => {
    // A running timer carries on, so people can read ahead while a coat sets.
    if (timer.phase !== 'running') timer.reset();
    setPosition(next);
    const nextStep = steps[next];
    AccessibilityInfo.announceForAccessibility(
      nextStep
        ? `Step ${next + 1} of ${steps.length}: ${stepText(nextStep.title, set.guide.swatches)}`
        : 'Your set is finished',
    );
  };

  const goBack = () => moveTo(position - 1);
  const timerInUse = timer.phase !== 'ready';
  const extras = (
    <>
      <SaveErrorNotice />
      {(step?.needsSetting || timerInUse) && <SettingTimerCard preset={preset} timer={timer} />}
    </>
  );

  if (!step) {
    return (
      <>
        {timer.phase === 'running' && <KeepAwake />}
        <FinishedView set={set} onBack={goBack}>
          {extras}
        </FinishedView>
      </>
    );
  }

  return (
    <>
      <KeepAwake />
      <StepView
        // A new step starts at the top of the page with all nails in view.
        key={step.id}
        set={set}
        step={step}
        onBack={goBack}
        onNext={() => {
          completeStep(set.id, step.id);
          moveTo(position + 1);
        }}
      >
        {extras}
      </StepView>
    </>
  );
}

/** Keeps the screen on while it is rendered. */
function KeepAwake() {
  useKeepAwake();
  return null;
}

function SaveErrorNotice() {
  const { saveError, retrySave } = useLibrary();
  if (!saveError) return null;
  return (
    <View accessibilityLiveRegion="polite" style={styles.notice}>
      <AppText>Your progress could not be saved on this phone.</AppText>
      <Button label="Save again" variant="secondary" onPress={retrySave} />
    </View>
  );
}

const styles = StyleSheet.create({ notice: { gap: spacing.sm } });
