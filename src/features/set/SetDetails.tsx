import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Button, Notice, ProgressBar, Screen } from '@/components';
import { progressText, setProgress, type SetProgress } from '@/domain/setProgress';
import type { SavedSet, Swatch } from '@/domain/types';
import { useLibrary } from '@/library';
import { NailSet } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

import { ColourList } from './ColourList';
import { RenameForm } from './RenameForm';
import { useShareSet, type ShareProblem } from './share/useShareSet';

const paintLabels: Record<SetProgress['status'], string> = {
  'not-started': 'Start painting',
  'in-progress': 'Continue painting',
  finished: 'Paint again',
};

const shareProblems: Record<ShareProblem, string> = {
  failed: 'The picture could not be made.',
  unavailable: 'This phone cannot share pictures from the app.',
};

type SetDetailsProps = {
  set: SavedSet;
  nailsWidth: number;
  onEditColour: (swatch: Swatch) => void;
  onDelete: () => void;
};

export function SetDetails({ set, nailsWidth, onEditColour, onDelete }: SetDetailsProps) {
  const router = useRouter();
  const colors = useTheme();
  const { saveError, retrySave, renameSet, resetProgress } = useLibrary();
  const sharing = useShareSet(set.guide);
  const [renaming, setRenaming] = useState(false);
  const { guide } = set;
  const progress = setProgress(set);
  const openPainting = () =>
    router.navigate({ pathname: '/paint/[setId]', params: { setId: set.id } });

  const confirmPaintAgain = () =>
    Alert.alert('Paint this set again?', 'Every step will be marked as not done.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Paint again',
        onPress: () => {
          resetProgress(set.id);
          openPainting();
        },
      },
    ]);

  return (
    <Screen
      title={renaming ? undefined : guide.title}
      scroll
      footer={
        <Button
          label={paintLabels[progress.status]}
          onPress={progress.status === 'finished' ? confirmPaintAgain : openPainting}
        />
      }
    >
      {renaming && (
        <RenameForm
          title={guide.title}
          onSave={(title) => {
            renameSet(set.id, title);
            setRenaming(false);
          }}
          onCancel={() => setRenaming(false)}
        />
      )}
      {saveError && (
        <Notice
          message="Your latest changes are not saved on this phone yet."
          tone="problem"
          actions={[{ label: 'Save again', onPress: retrySave }]}
        />
      )}
      <View style={styles.nails}>
        <NailSet
          guide={guide}
          width={nailsWidth}
          outlineColor={colors.text}
          accessibilityLabel={`${guide.title}, finished design`}
        />
      </View>
      <View style={styles.progress}>
        <AppText variant="label">{progressText(progress)}</AppText>
        <ProgressBar
          progress={progress.completed / progress.total}
          label="Painting progress"
          valueText={progressText(progress)}
        />
      </View>
      <View style={styles.actions}>
        <Button
          label="Trace outlines"
          variant="secondary"
          onPress={() => router.navigate({ pathname: '/trace/[setId]', params: { setId: set.id } })}
        />
        <Button
          label="Share picture"
          variant="secondary"
          loading={sharing.busy}
          onPress={sharing.share}
        />
      </View>
      {sharing.problem && (
        <Notice
          message={shareProblems[sharing.problem]}
          tone="problem"
          actions={[
            sharing.problem === 'failed'
              ? { label: 'Try again', onPress: sharing.share }
              : { label: 'Dismiss', onPress: sharing.dismissProblem },
          ]}
        />
      )}
      <View>
        <AppText variant="heading">Colours</AppText>
        <AppText tone="muted">Tap a colour to change it.</AppText>
        <ColourList swatches={guide.swatches} onPick={onEditColour} />
      </View>
      <View style={styles.actions}>
        {!renaming && <Button label="Rename" variant="quiet" onPress={() => setRenaming(true)} />}
        <Button label="Delete set" variant="quiet" onPress={onDelete} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  nails: { paddingVertical: spacing.sm },
  progress: { gap: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
