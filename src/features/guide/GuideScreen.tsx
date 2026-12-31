import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getGuide } from '@/catalogue';
import { AppText, EmptyState, Screen, useContentWidth } from '@/components';
import { difficultyNames, formatDuration, spokenDuration } from '@/domain/labels';
import { stepText } from '@/domain/stepText';
import type { Guide } from '@/domain/types';
import { NailSet } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

import { PaintingActions } from './PaintingActions';
import { StepList } from './StepList';
import { ColoursNeeded, ToolsNeeded } from './Supplies';

export type GuideScreenProps = { guideId: string };

export function GuideScreen({ guideId }: GuideScreenProps) {
  const guide = getGuide(guideId);
  // The key clears the selected step when the route changes to another guide.
  return guide ? <GuideDetails key={guide.id} guide={guide} /> : <GuideNotFound />;
}

function GuideNotFound() {
  const router = useRouter();
  return (
    <Screen title="Guide" scroll>
      <EmptyState
        title="This guide is not here"
        message="The link may be old or mistyped. All the guides are on the Guides tab."
        action={{ label: 'See all guides', onPress: () => router.dismissTo('/') }}
      />
    </Screen>
  );
}

function previewLabel({ title, steps, swatches }: Guide, stepId: string | undefined): string {
  const index = steps.findIndex(({ id }) => id === stepId);
  const step = steps[index];
  return step
    ? `${title} after step ${index + 1} of ${steps.length}, ${stepText(step.title, swatches)}`
    : `${title}, finished set`;
}

function GuideDetails({ guide }: { guide: Guide }) {
  const { title, difficulty, minutes, swatches, steps } = guide;
  const colors = useTheme();
  const width = useContentWidth();
  const [previewStepId, setPreviewStepId] = useState<string>();

  const togglePreview = (stepId: string) =>
    setPreviewStepId((current) => (current === stepId ? undefined : stepId));

  return (
    <Screen
      scroll
      pinned={
        <NailSet
          guide={guide}
          width={width}
          throughStepId={previewStepId}
          outlineColor={colors.text}
          accessibilityLabel={previewLabel(guide, previewStepId)}
        />
      }
      footer={<PaintingActions guide={guide} />}
    >
      <View style={styles.sections}>
        <View>
          <AppText variant="display">{title}</AppText>
          <AppText
            tone="muted"
            accessibilityLabel={`${difficultyNames[difficulty]}, ${spokenDuration(minutes)}`}
          >
            {`${difficultyNames[difficulty]}, ${formatDuration(minutes)}`}
          </AppText>
        </View>
        <ColoursNeeded swatches={swatches} />
        <ToolsNeeded steps={steps} />
        <View style={styles.steps}>
          <AppText variant="heading">Steps</AppText>
          <AppText tone="muted">
            Tap a step to see the set at that point. Tap it again to see the finished set.
          </AppText>
          <StepList
            steps={steps}
            swatches={swatches}
            selectedStepId={previewStepId}
            onSelect={togglePreview}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sections: { gap: spacing.lg },
  steps: { gap: spacing.sm },
});
