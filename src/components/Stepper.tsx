import { StyleSheet, View } from 'react-native';

import { spacing, touchTarget } from '@/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

export type StepperProps = {
  label: string;
  valueText: string;
  /** What minus and plus do to the value. */
  directions?: readonly [decrease: string, increase: string];
  /** Left out when the value cannot go lower. */
  onDecrease?: () => void;
  /** Left out when the value cannot go higher. */
  onIncrease?: () => void;
};

/** A value with fine minus and plus buttons. VoiceOver treats it as one adjustable control. */
export function Stepper({
  label,
  valueText,
  directions: [decrease, increase] = ['smaller', 'larger'],
  onDecrease,
  onIncrease,
}: StepperProps) {
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: valueText }}
      accessibilityActions={[{ name: 'decrement' }, { name: 'increment' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        nativeEvent.actionName === 'increment' ? onIncrease?.() : onDecrease?.()
      }
      style={styles.row}
    >
      <AppText variant="label" style={styles.label}>
        {label}
      </AppText>
      <IconButton
        icon="remove"
        label={`${label}: ${decrease}`}
        disabled={!onDecrease}
        onPress={() => onDecrease?.()}
      />
      <AppText style={styles.value}>{valueText}</AppText>
      <IconButton
        icon="add"
        label={`${label}: ${increase}`}
        disabled={!onIncrease}
        onPress={() => onIncrease?.()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: touchTarget.minimum, flexDirection: 'row', alignItems: 'center' },
  label: { flex: 1 },
  /** Wide enough for the longest value, so the buttons stay put while it changes. */
  value: {
    minWidth: 84,
    paddingHorizontal: spacing.xs,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
