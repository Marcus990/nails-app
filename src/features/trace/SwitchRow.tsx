import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components';
import { spacing, touchTarget, useTheme } from '@/theme';

type SwitchRowProps = {
  label: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

/** The whole row is the control, which makes it easy to hit with polish on your hands. */
export function SwitchRow({ label, hint, value, onChange }: SwitchRowProps) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.row}
    >
      <View style={styles.text}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      </View>
      <View pointerEvents="none" accessibilityElementsHidden>
        <Switch
          value={value}
          trackColor={{ true: colors.text, false: colors.surfaceStrong }}
          thumbColor={value ? colors.background : undefined}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget.minimum,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  text: { flex: 1 },
});
