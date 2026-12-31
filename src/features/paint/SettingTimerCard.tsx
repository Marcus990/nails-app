import { StyleSheet, View } from 'react-native';

import { AppText, Button, Card } from '@/components';
import { spacing } from '@/theme';

import { describeTime, formatTime, type TimerPreset } from './settingTimer';
import type { SettingTimer } from './useSettingTimer';

type SettingTimerCardProps = { preset: TimerPreset; timer: SettingTimer };

export function SettingTimerCard({ preset, timer }: SettingTimerCardProps) {
  const finished = timer.phase === 'finished';
  return (
    <Card style={styles.card}>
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
          <View style={styles.row}>
            <View style={styles.cell}>
              <Button
                label={`${change} less`}
                variant="quiet"
                disabled={!timer.canShorten}
                onPress={timer.shorten}
              />
            </View>
            <View style={styles.cell}>
              <Button
                label={`${change} more`}
                variant="quiet"
                disabled={!timer.canLengthen}
                onPress={timer.lengthen}
              />
            </View>
          </View>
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
        <View style={styles.row}>
          <View style={styles.cell}>
            <Button {...toggle} variant="secondary" />
          </View>
          <View style={styles.cell}>
            <Button label="Reset timer" variant="quiet" onPress={timer.reset} />
          </View>
        </View>
      );
    }
    case 'finished':
      return <Button label="Reset timer" variant="secondary" onPress={timer.reset} />;
  }
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  time: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1 },
});
