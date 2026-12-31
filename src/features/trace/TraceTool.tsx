import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';

import { fingerNames } from '@/domain/fingers';
import { stepText } from '@/domain/stepText';
import type { Guide, Settings } from '@/domain/types';
import { calibrationStatus, nailSizeInPoints, pointsPerMm, useDeviceScreen } from '@/measure';
import { nailAspect } from '@/nail-art';
import { lightColors } from '@/theme';

import { LifeSizeNail } from './LifeSizeNail';
import { TraceControls, type TraceOptions } from './TraceControls';
import { hasLines, traceContent, type TraceGap, type TraceSelection } from './traceContent';
import { UnlockBar } from './UnlockBar';
import { useTracingLight } from './useTracingLight';

type TraceToolProps = {
  guide: Guide;
  settings: Pick<Settings, 'nailSizes' | 'calibration'>;
  initial: TraceSelection;
};

const gapHints: Record<TraceGap, string> = {
  'not-painted': 'This step skips this nail, so there is nothing new to trace.',
  'no-lines': 'A full coat has no lines inside, so only the nail edge is shown.',
};

/** Shows one nail at its true size on white, with controls that can be locked away. */
export function TraceTool({ guide, settings, initial }: TraceToolProps) {
  const [options, setOptions] = useState<TraceOptions>({
    ...initial,
    mode: 'outline',
    mirrored: false,
  });
  const [locked, setLocked] = useState(false);
  const [dismissedStatus, setDismissedStatus] = useState<string>();
  const [stageHeight, setStageHeight] = useState<number>();
  const { brightnessFailed } = useTracingLight();
  const deviceScreen = useDeviceScreen();

  const { finger, stepId, mode, mirrored } = options;
  const scaleInput = { ...deviceScreen, calibration: settings.calibration };
  const scaleStatus = calibrationStatus(scaleInput);
  const widthMm = settings.nailSizes[finger];
  const nail = nailSizeInPoints({
    widthMm,
    aspect: nailAspect(guide.length),
    pointsPerMm: pointsPerMm(scaleInput).pointsPerMm,
  });
  const content = traceContent(guide, options);
  const tallerThanStage = stageHeight !== undefined && nail.height > stageHeight;

  const hints = [
    brightnessFailed && 'The brightness could not be raised. Turn it up in Control Centre.',
    tallerThanStage && 'This nail is longer than the space above. Lock to see all of it.',
    content.gap && (content.gap === 'not-painted' || mode === 'outline') && gapHints[content.gap],
    mode === 'outline' &&
      hasLines(content.earlierLayers) &&
      'Faint lines show the steps before this one.',
  ].filter((hint) => typeof hint === 'string');

  const step = guide.steps.find(({ id }) => id === stepId);
  const stepTitle = step ? stepText(step.title, guide.swatches) : 'All steps';
  const description = [
    `${fingerNames[finger]} nail, life size, ${widthMm} mm wide`,
    stepTitle,
    mirrored && 'Mirrored',
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          // The drawing needs the room a title of its own would take.
          title: guide.title,
          headerShown: !locked,
          gestureEnabled: !locked,
          autoHideHomeIndicator: locked,
        }}
      />
      <StatusBar hidden={locked} />
      <SafeAreaView edges={{ top: true }}>
        <View
          testID="trace-stage"
          style={[styles.stage, tallerThanStage && styles.fromTip]}
          onLayout={({ nativeEvent }) => setStageHeight(nativeEvent.layout.height)}
        >
          <LifeSizeNail
            guide={guide}
            content={content}
            stepId={stepId}
            mode={mode}
            mirrored={mirrored}
            width={nail.width}
            accessibilityLabel={description}
          />
        </View>
      </SafeAreaView>
      {locked ? (
        <UnlockBar onUnlock={() => setLocked(false)} />
      ) : (
        <TraceControls
          guide={guide}
          options={options}
          onChange={(changes) => setOptions((current) => ({ ...current, ...changes }))}
          nailWidthMm={widthMm}
          hints={hints}
          scaleStatus={scaleStatus}
          // Asks again when the reason changes, such as after unfolding the phone.
          onDismissScale={
            dismissedStatus === scaleStatus ? undefined : () => setDismissedStatus(scaleStatus)
          }
          onLock={() => setLocked(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: lightColors.surface },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  /** Cuts a long nail off at the cuticle, never at both ends. */
  fromTip: { justifyContent: 'flex-start' },
});
