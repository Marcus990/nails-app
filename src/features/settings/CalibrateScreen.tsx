import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, Notice, Screen } from '@/components';
import type { ScreenCalibration } from '@/domain/types';
import {
  calibrateFromCard,
  calibrationStatus,
  cardShortSideInPoints,
  pointsPerMm,
  useDeviceScreen,
  type CalibrationResult,
} from '@/measure';
import { spacing } from '@/theme';

import { CardOutline } from './CardOutline';
import { scaleDescriptions } from './scaleDescriptions';
import { SettingsGate } from './SettingsGate';
import { Stepper } from './Stepper';

/** At least one pixel on every iPhone, and under a tenth of a millimetre. */
const FINE_STEP_POINTS = 0.5;
/** Narrower than any real card on any phone, so the drag has room on both sides of the answer. */
const MIN_OUTLINE_POINTS = 200;
/** `Screen` pads its content by this much on both sides. */
const SCREEN_PADDING = spacing.md;

type Problem = Extract<CalibrationResult, { ok: false }>['reason'];

const problemMessages: Record<Problem, string> = {
  invalid: 'That size could not be read. Move the edge and try again.',
  'too-small':
    'That is too narrow for a bank card. Check that its short side runs across the phone, then widen the shape.',
  'too-large':
    'That is too wide for the short side of a bank card. Check that you are not matching the long side.',
};

export function CalibrateScreen() {
  const { screenWidthPoints } = useDeviceScreen();
  return (
    <SettingsGate title="Check screen size">
      {({ settings, updateSettings }) => (
        // Another screen has another scale, so unfolding the phone starts the match again.
        <CardMatch
          key={screenWidthPoints}
          calibration={settings.calibration}
          onChange={(calibration) => updateSettings({ calibration })}
        />
      )}
    </SettingsGate>
  );
}

type CardMatchProps = {
  calibration?: ScreenCalibration;
  onChange: (calibration: ScreenCalibration | undefined) => void;
};

function CardMatch({ calibration, onChange }: CardMatchProps) {
  const deviceScreen = useDeviceScreen();
  const { screenWidthPoints } = deviceScreen;
  const maxWidth = screenWidthPoints - SCREEN_PADDING;
  const fit = (width: number) => Math.min(maxWidth, Math.max(MIN_OUTLINE_POINTS, width));
  const startingWidth = (saved?: ScreenCalibration) =>
    fit(cardShortSideInPoints(pointsPerMm({ ...deviceScreen, calibration: saved }).pointsPerMm));

  const [width, setWidth] = useState(() => startingWidth(calibration));
  const result = calibrateFromCard({ shortSidePoints: width, screenWidthPoints });
  const changeWidth = (next: number) => setWidth(fit(next));

  const save = () => {
    if (!result.ok) return;
    onChange(result.calibration);
    router.back();
  };
  const reset = () => {
    onChange(undefined);
    setWidth(startingWidth());
  };

  return (
    <Screen
      title="Check screen size"
      scroll
      footer={<Button label="Save screen size" disabled={!result.ok} onPress={save} />}
    >
      <AppText>
        Hold a bank card upright against the screen, so its short side runs across the phone. Line
        up its left edge with the left edge of the shape. Then drag the right edge until both match.
      </AppText>
      <View style={styles.outline}>
        <CardOutline width={width} onChange={changeWidth} />
      </View>
      <Stepper
        label="Fine adjustment"
        valueText={`${width.toFixed(1)} pt`}
        onDecrease={
          width > MIN_OUTLINE_POINTS ? () => changeWidth(width - FINE_STEP_POINTS) : undefined
        }
        onIncrease={width < maxWidth ? () => changeWidth(width + FINE_STEP_POINTS) : undefined}
      />
      {!result.ok && <Notice tone="problem" message={problemMessages[result.reason]} />}
      <AppText tone="muted">
        Any bank card works, as they are all the same size. Only the width of this shape is saved:
        the app does not see or store any card details.
      </AppText>
      <AppText tone="muted">
        {scaleDescriptions[calibrationStatus({ ...deviceScreen, calibration })]}
      </AppText>
      {calibration && <Button label="Reset screen size" variant="quiet" onPress={reset} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Lets the shape reach the right side of the screen, as a card nearly fills a small phone. */
  outline: { marginRight: -SCREEN_PADDING },
});
