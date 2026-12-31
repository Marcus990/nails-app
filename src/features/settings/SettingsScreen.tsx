import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, ChipGroup, Notice, Screen } from '@/components';
import { fingerNames } from '@/domain/fingers';
import { FINGERS, type Finger, type NailSizes, type PolishSystem } from '@/domain/types';
import type { UseSettings } from '@/library';
import {
  NAIL_SIZE_PRESETS,
  NAIL_WIDTH_LIMITS_MM,
  calibrationStatus,
  matchPreset,
  nailSizePresets,
  useDeviceScreen,
} from '@/measure';
import { spacing } from '@/theme';

import { nextNailWidth } from './nailWidthSteps';
import { scaleDescriptions } from './scaleDescriptions';
import { SettingsGate } from './SettingsGate';
import { Stepper } from './Stepper';

const polishSystems: { value: PolishSystem; label: string }[] = [
  { value: 'gel', label: 'Gel' },
  { value: 'regular', label: 'Regular' },
];

const presets = NAIL_SIZE_PRESETS.map((preset) => ({ value: preset, label: preset }));

export function SettingsScreen() {
  return (
    <SettingsGate title="Settings">{(settings) => <SettingsForm {...settings} />}</SettingsGate>
  );
}

function SettingsForm({
  settings: { polishSystem, nailSizes, calibration },
  updateSettings,
  saveError,
  retrySave,
  recovery,
  dismissRecovery,
}: UseSettings) {
  const scaleStatus = calibrationStatus({ ...useDeviceScreen(), calibration });

  return (
    <Screen title="Settings" scroll>
      {saveError && (
        <Notice
          tone="problem"
          message="Your last change is not saved on this phone yet."
          actions={[{ label: 'Try again', onPress: retrySave }]}
        />
      )}
      {recovery && (
        <Notice
          tone="problem"
          message="Some saved settings could not be read, so they are back to the usual values. Please check them."
          actions={[{ label: 'OK', onPress: dismissRecovery }]}
        />
      )}
      <Section title="Polish">
        <ChipGroup
          label="Which polish do you use?"
          options={polishSystems}
          value={polishSystem}
          onChange={(value) => updateSettings({ polishSystem: value })}
        />
        <AppText tone="muted">Gel is cured under a lamp. Regular polish dries in the air.</AppText>
      </Section>
      <Section title="Nail sizes">
        <AppText tone="muted">
          Measure each nail or tip flat across its widest part, not over the curve. Sizes vary
          between brands, so use a preset as a start and adjust it.
        </AppText>
        <ChipGroup
          label="Preset"
          options={presets}
          value={matchPreset(nailSizes)}
          onChange={(preset) => preset && updateSettings({ nailSizes: nailSizePresets[preset] })}
        />
        <NailWidths sizes={nailSizes} onChange={(sizes) => updateSettings({ nailSizes: sizes })} />
      </Section>
      <Section title="Screen size">
        <AppText tone="muted">{scaleDescriptions[scaleStatus]}</AppText>
        <Button
          label="Check screen size"
          variant="secondary"
          onPress={() => router.push('/calibrate')}
        />
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="title">{title}</AppText>
      {children}
    </View>
  );
}

type NailWidthsProps = { sizes: NailSizes; onChange: (sizes: NailSizes) => void };

function NailWidths({ sizes, onChange }: NailWidthsProps) {
  const step = (finger: Finger, direction: 1 | -1) =>
    onChange({ ...sizes, [finger]: nextNailWidth(sizes[finger], direction) });

  return (
    <View>
      {FINGERS.map((finger) => (
        <Stepper
          key={finger}
          label={fingerNames[finger]}
          valueText={`${sizes[finger]} mm`}
          onDecrease={sizes[finger] > NAIL_WIDTH_LIMITS_MM.min ? () => step(finger, -1) : undefined}
          onIncrease={sizes[finger] < NAIL_WIDTH_LIMITS_MM.max ? () => step(finger, 1) : undefined}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md, paddingTop: spacing.md },
});
