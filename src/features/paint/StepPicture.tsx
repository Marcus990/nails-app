import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText, Button } from '@/components';
import { stepText } from '@/domain/stepText';
import type { Finger, Guide, Step } from '@/domain/types';
import { nailAspect, NailSet, NailView } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

import { fingersInStep, nextFinger } from './stepDetails';

/** Largest share of the screen an enlarged nail takes, so the instruction stays in sight. */
const ENLARGED_WIDTH_SHARE = 0.55;
const ENLARGED_HEIGHT_SHARE = 0.4;

type StepPictureProps = {
  guide: Guide;
  step: Step;
  /** The nail to show enlarged. All nails when undefined. */
  finger?: Finger;
  onChangeFinger: (finger: Finger | undefined) => void;
};

/** The set as it looks once a step is done, or one of its nails enlarged. */
export function StepPicture({ guide, step, finger, onChangeFinger }: StepPictureProps) {
  const colors = useTheme();
  const window = useWindowDimensions();
  const painted = fingersInStep(guide, step.id);
  const drawing = {
    throughStepId: step.id,
    highlightStepId: step.id,
    outlineColor: colors.text,
  };

  if (finger === undefined) {
    return (
      <View style={styles.container}>
        <NailSet
          {...drawing}
          guide={guide}
          width={window.width - 2 * spacing.md}
          accessibilityLabel={`Your set after this step: ${stepText(step.title, guide.swatches)}`}
          nailButtons={{
            label: (nail) =>
              `Enlarge the ${nail} nail${painted.includes(nail) ? ', painted in this step' : ''}`,
            onPress: onChangeFinger,
          }}
        />
        <AppText variant="caption" tone="muted">
          Tap a nail to enlarge it
        </AppText>
      </View>
    );
  }

  const next = nextFinger(painted, finger);
  const width = Math.min(
    window.width * ENLARGED_WIDTH_SHARE,
    (window.height * ENLARGED_HEIGHT_SHARE) / nailAspect(guide.length),
  );
  return (
    <View style={styles.container}>
      <AppText variant="heading">{`${capitalize(finger)} nail`}</AppText>
      <NailView
        {...drawing}
        shape={guide.shape}
        length={guide.length}
        swatches={guide.swatches}
        layers={guide.nails.find((nail) => nail.finger === finger)?.layers ?? []}
        stepIds={guide.steps.map(({ id }) => id)}
        width={width}
        accessibilityLabel={`The ${finger} nail after this step: ${stepText(step.title, guide.swatches)}`}
      />
      {!painted.includes(finger) && (
        <AppText tone="muted">Nothing to paint on this nail in this step.</AppText>
      )}
      <View style={styles.controls}>
        <Button label="Show all nails" variant="quiet" onPress={() => onChangeFinger(undefined)} />
        {next && (
          <Button
            label={`Next nail: ${next}`}
            variant="secondary"
            onPress={() => onChangeFinger(next)}
          />
        )}
      </View>
    </View>
  );
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.sm },
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
