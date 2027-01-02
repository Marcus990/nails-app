import { useRouter } from 'expo-router';
import { useMemo, type Dispatch } from 'react';
import { StyleSheet } from 'react-native';

import { AppText, Button, LoadingState, Notice, Screen } from '@/components';

import { buildPhotoGuide, type PhotoAnalysis } from '@/photo-analysis';

import { Comparison } from './Comparison';
import { usePhotoArtist } from './photoArtist';
import { DEFAULT_TITLE, type PhotoDraft, type PhotoDraftAction } from './photoDraft';
import { useAnalysis, type AnalysisProblem } from './useAnalysis';

type Remedy = 'outlines' | 'photo' | 'retry' | 'faithful';

const remedyLabels: Record<Remedy, string> = {
  outlines: 'Change the outlines',
  photo: 'Choose another photo',
  retry: 'Try again',
  faithful: 'Back to the first drawing',
};

/** What went wrong in plain words, and the things to try. */
const problems: Record<AnalysisProblem, { message: string; remedies: Remedy[] }> = {
  'no-frames': { message: 'No nails are marked. Mark at least one.', remedies: ['outlines'] },
  'too-many-frames': {
    message: 'Too many nails are marked. Keep up to five, one for each finger.',
    remedies: ['outlines'],
  },
  'repeated-finger': {
    message: 'Two nails have the same finger. Choose a different finger for one of them.',
    remedies: ['outlines'],
  },
  'invalid-frame': {
    message: 'One of the outlines is too small or too narrow to read. Make it fit its nail.',
    remedies: ['outlines'],
  },
  'frame-outside-image': {
    message:
      'One of the outlines is partly outside the photo. Move it onto its nail, or remove it.',
    remedies: ['outlines'],
  },
  'invalid-image': {
    message: 'This photo could not be read. Choose another one.',
    remedies: ['photo'],
  },
  'unknown-color': {
    message: 'The colours could not be worked out. Try again.',
    remedies: ['retry'],
  },
  'last-color': { message: 'The colours could not be worked out. Try again.', remedies: ['retry'] },
  'no-easier-version': {
    message: 'The AI could not draw an easier version. Your first drawing is kept.',
    remedies: ['retry', 'faithful'],
  },
  unknown: {
    message: 'Something went wrong while reading the photo. Your outlines are kept.',
    remedies: ['retry'],
  },
};

type AnalysisViewProps = {
  title: string;
  draft: PhotoDraft;
  dispatch: Dispatch<PhotoDraftAction>;
};

type DrawingProgressProps = { draft: PhotoDraft; soFar: PhotoAnalysis | undefined };

/** The nails from the photo, with each drawing below it as soon as it is finished. */
function DrawingProgress({ draft, soFar }: DrawingProgressProps) {
  const { id, shape, length, frames } = draft;
  const guide = useMemo(
    () =>
      soFar
        ? buildPhotoGuide({ analysis: soFar, id, title: DEFAULT_TITLE, shape, length })
        : { shape, length, swatches: [], nails: [] },
    [soFar, id, shape, length],
  );
  return (
    <>
      <Comparison draft={draft} guide={guide} />
      <AppText tone="muted" style={styles.centered} accessibilityLiveRegion="polite">
        {soFar
          ? `${soFar.nails.length} of ${frames.length} nails are ready.`
          : 'An AI is redrawing your nails. This can take a minute.'}
      </AppText>
    </>
  );
}

/** Reads the colours from the photo. Going back or cancelling keeps the outlines. */
export function AnalysisView({ title, draft, dispatch }: AnalysisViewProps) {
  const router = useRouter();
  const artist = usePhotoArtist();
  const { problem, soFar, retry } = useAnalysis(draft, dispatch);
  const backToOutlines = () => router.dismissTo('/photo/mark');
  const backToFaithful = () => dispatch({ type: 'levelChosen', level: 'faithful' });

  if (problem) {
    const { message, remedies } = problems[problem];
    const actions: Record<Remedy, () => void> = {
      outlines: backToOutlines,
      photo: () => router.dismissTo('/photo'),
      retry,
      faithful: backToFaithful,
    };
    return (
      <Screen title={title} scroll>
        <Notice
          tone="problem"
          message={message}
          actions={remedies.map((remedy) => ({
            label: remedyLabels[remedy],
            onPress: actions[remedy],
          }))}
        />
      </Screen>
    );
  }

  const isEasier = draft.level === 'easier';
  const cancel = isEasier ? backToFaithful : backToOutlines;
  return (
    <Screen
      title={title}
      scroll
      footer={<Button label="Cancel" variant="secondary" onPress={cancel} />}
    >
      <LoadingState label={isEasier ? 'Drawing an easier version' : 'Finding the colours'} />
      {artist ? (
        <DrawingProgress draft={draft} soFar={soFar} />
      ) : (
        <AppText tone="muted" style={styles.centered}>
          Finding the colours and shapes. This can take a few seconds.
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ centered: { textAlign: 'center' } });
