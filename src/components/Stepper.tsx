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
      <View style={styles.controls}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  /** The controls move below the label when both do not fit, for example with large text. */
  row: {
    minHeight: touchTarget.minimum,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  label: { flexGrow: 1, maxWidth: '100%' },
  controls: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
  /** Wide enough for the longest value, so the buttons stay put while it changes. */
  value: {
    flexShrink: 1,
    minWidth: 84,
    paddingHorizontal: spacing.xs,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
