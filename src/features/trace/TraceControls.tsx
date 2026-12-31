import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';

import { AppText, Button, ChipGroup, Notice } from '@/components';
import { fingerNames } from '@/domain/fingers';
import { stepText } from '@/domain/stepText';
import type { Finger, Guide } from '@/domain/types';
import type { CalibrationStatus } from '@/measure';
import { spacing, useTheme } from '@/theme';

import type { TraceMode } from './LifeSizeNail';
import { SwitchRow } from './SwitchRow';

export type TraceOptions = {
  finger: Finger;
  stepId?: string;
  mode: TraceMode;
  mirrored: boolean;
};

type TraceControlsProps = {
  guide: Pick<Guide, 'nails' | 'steps' | 'swatches'>;
  options: TraceOptions;
  onChange: (changes: Partial<TraceOptions>) => void;
  nailWidthMm: number;
  /** Explains what is drawn, when that may not be obvious. */
  hints: readonly string[];
  scaleStatus: CalibrationStatus;
  onDismissScale?: () => void;
  onLock: () => void;
};

const modes: { value: TraceMode; label: string }[] = [
  { value: 'outline', label: 'Outline' },
  { value: 'color', label: 'Colour' },
];

/** Asks for a check of the screen size. A measured screen needs none. */
const scaleMessages: Partial<Record<CalibrationStatus, string>> = {
  known:
    'The size is set for this phone model, but not measured. Check it with a bank card before you trace.',
  estimated:
    'We do not know this phone’s screen, so the size is a guess. Check it with a bank card before you trace.',
  outdated:
    'Your saved screen size does not match this screen, so it is not used. Check it again with a bank card.',
};

export function TraceControls({
  guide,
  options: { finger, stepId, mode, mirrored },
  onChange,
  nailWidthMm,
  hints,
  scaleStatus,
  onDismissScale,
  onLock,
}: TraceControlsProps) {
  const colors = useTheme();
  const surface = { backgroundColor: colors.background, borderTopColor: colors.border };
  const scaleMessage = scaleMessages[scaleStatus];

  return (
    <>
      <ScrollView style={[styles.panel, surface]} contentContainerStyle={styles.content}>
        {scaleMessage && onDismissScale && (
          <Notice
            message={scaleMessage}
            actions={[
              { label: 'Check size', onPress: () => router.push('/calibrate') },
              { label: 'Not now', onPress: onDismissScale },
            ]}
          />
        )}
        {hints.map((hint) => (
          <AppText key={hint} tone="muted">
            {hint}
          </AppText>
        ))}
        <ChipGroup
          label="Finger"
          scroll
          options={guide.nails.map((nail) => ({
            value: nail.finger,
            label: fingerNames[nail.finger],
          }))}
          value={finger}
          onChange={(value) => onChange({ finger: value })}
        />
        <ChipGroup
          label="Step"
          scroll
          options={[
            { value: undefined, label: 'All steps' },
            ...guide.steps.map(({ id, title }, index) => ({
              value: id,
              label: `${index + 1}. ${stepText(title, guide.swatches)}`,
            })),
          ]}
          value={stepId}
          onChange={(value) => onChange({ stepId: value })}
        />
        <ChipGroup
          label="Show as"
          options={modes}
          value={mode}
          onChange={(value) => onChange({ mode: value })}
        />
        <SwitchRow
          label="Mirror"
          hint="For peel-off decals, which go on face down"
          value={mirrored}
          onChange={(value) => onChange({ mirrored: value })}
        />
        <AppText variant="caption" tone="muted">
          {`Drawn ${nailWidthMm} mm wide, from your nail sizes.`}
        </AppText>
        <Button
          label="Change nail sizes"
          variant="quiet"
          onPress={() => router.push('/settings')}
        />
      </ScrollView>
      <SafeAreaView edges={{ bottom: true }} style={[styles.footer, surface]}>
        <View style={styles.footerContent}>
          <AppText variant="caption" tone="muted">
            Cover the screen with clear film. Keep wet gel and your lamp away from the phone.
          </AppText>
          <Button label="Lock to trace" onPress={onLock} />
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  /** Leaves most of the screen to the drawing. */
  panel: { flexGrow: 0, maxHeight: '42%', borderTopWidth: StyleSheet.hairlineWidth },
  content: { gap: spacing.md, padding: spacing.md },
  footer: { flex: 0, borderTopWidth: StyleSheet.hairlineWidth },
  footerContent: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
