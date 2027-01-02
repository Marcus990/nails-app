import { StyleSheet } from 'react-native';

import { AppText, Button, ButtonRow, Card } from '@/components';
import { fontFamilies, spacing, useTheme } from '@/theme';

import { describeTime, formatTime, type TimerPreset } from './settingTimer';
import type { SettingTimer } from './useSettingTimer';

type SettingTimerCardProps = { preset: TimerPreset; timer: SettingTimer };

export function SettingTimerCard({ preset, timer }: SettingTimerCardProps) {
  const colors = useTheme();
  const finished = timer.phase === 'finished';
  return (
    <Card style={[styles.card, { backgroundColor: colors.surfaceStrong }]}>
      <AppText variant="heading">{finished ? preset.doneMessage : preset.title}</AppText>
      {!finished && (
        <AppText
          variant="display"
          accessibilityRole="timer"
          accessibilityLabel={`${describeTime(timer.remainingMs)} left`}
          style={styles.time}
        >
          {formatTime(timer.remainingMs)}
        </AppText>
      )}
      <AppText tone="muted">{preset.advice}</AppText>
      <TimerControls preset={preset} timer={timer} />
    </Card>
  );
}

function TimerControls({ preset, timer }: SettingTimerCardProps) {
  switch (timer.phase) {
    case 'ready': {
      const change = describeTime(preset.stepMs);
      return (
        <>
          <ButtonRow>
            <Button
              label={`−${change}`}
              variant="quiet"
              disabled={!timer.canShorten}
              onPress={timer.shorten}
            />
            <Button
              label={`+${change}`}
              variant="quiet"
              disabled={!timer.canLengthen}
              onPress={timer.lengthen}
            />
          </ButtonRow>
          <Button label="Start timer" variant="secondary" onPress={timer.start} />
        </>
      );
    }
    case 'running':
    case 'paused': {
      const toggle =
        timer.phase === 'running'
          ? { label: 'Pause timer', onPress: timer.pause }
          : { label: 'Resume timer', onPress: timer.start };
      return (
        <ButtonRow>
          <Button {...toggle} variant="secondary" />
          <Button label="Reset timer" variant="quiet" onPress={timer.reset} />
        </ButtonRow>
      );
    }
    case 'finished':
      return <Button label="Reset timer" variant="secondary" onPress={timer.reset} />;
  }
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  /** The digits of the title font differ in width, which would make the time jump about. */
  time: { fontFamily: fontFamilies.strong, fontVariant: ['tabular-nums'] },
});
