import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';

import { AppText } from '@/components';
import { radius, spacing, touchTarget, useTheme } from '@/theme';

/** Long enough that a resting hand or a pen stroke does not unlock the drawing. */
const HOLD_TO_UNLOCK_MS = 1000;

/** The only thing that reacts to touch while the drawing is locked. */
export function UnlockBar({ onUnlock }: { onUnlock: () => void }) {
  const colors = useTheme();
  const [holding, setHolding] = useState(false);

  return (
    <SafeAreaView
      edges={{ bottom: true }}
      style={[styles.bar, { backgroundColor: colors.background }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Unlock the drawing"
        accessibilityHint="Double tap to show the controls again"
        // VoiceOver, Voice Control and Switch Control cannot hold, so activating unlocks at once.
        onAccessibilityTap={onUnlock}
        delayLongPress={HOLD_TO_UNLOCK_MS}
        onLongPress={onUnlock}
        onPressIn={() => setHolding(true)}
        onPressOut={() => setHolding(false)}
        style={[styles.button, { backgroundColor: holding ? colors.border : colors.surfaceStrong }]}
      >
        <AppText variant="label" style={styles.label}>
          {holding ? 'Keep holding to unlock' : 'Locked. Press and hold here to unlock'}
        </AppText>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flex: 0 },
  button: {
    minHeight: touchTarget.comfortable,
    alignItems: 'center',
    justifyContent: 'center',
    margin: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  label: { textAlign: 'center' },
});
