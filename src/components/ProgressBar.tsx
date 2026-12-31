import { StyleSheet, View } from 'react-native';

import { radius, useTheme } from '@/theme';

const BAR_HEIGHT = 6;

export type ProgressBarProps = {
  /** Fraction complete, from 0 to 1. Values outside the range are clamped. */
  progress: number;
  /** What is progressing, such as "Painting progress". */
  label: string;
  /** Read by VoiceOver in place of the percentage, such as "Step 2 of 6". */
  valueText?: string;
};

function toPercent(progress: number): number {
  if (Number.isNaN(progress)) return 0;
  return Math.round(Math.min(Math.max(progress, 0), 1) * 100);
}

export function ProgressBar({ progress, label, valueText }: ProgressBarProps) {
  const colors = useTheme();
  const percent = toPercent(progress);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent, text: valueText }}
      style={[styles.track, { backgroundColor: colors.surfaceStrong }]}
    >
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: colors.text }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: BAR_HEIGHT, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});
