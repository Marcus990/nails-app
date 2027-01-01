import { useRouter } from 'expo-router';
import type { Dispatch } from 'react';
import { StyleSheet } from 'react-native';

import { AppText, Button, LoadingState, Notice, Screen } from '@/components';

import { usePhotoArtist } from './photoArtist';
import type { PhotoDraft, PhotoDraftAction } from './photoDraft';
import { useAnalysis, type AnalysisProblem } from './useAnalysis';

type Remedy = 'outlines' | 'photo' | 'retry';

const remedyLabels: Record<Remedy, string> = {
  outlines: 'Change the outlines',
  photo: 'Choose another photo',
  retry: 'Try again',
};

/** What went wrong in plain words, and the first thing to try. */
const problems: Record<AnalysisProblem, { message: string; remedy: Remedy }> = {
  'no-frames': { message: 'No nails are marked. Mark at least one.', remedy: 'outlines' },
  'too-many-frames': {
    message: 'Too many nails are marked. Keep up to five, one for each finger.',
    remedy: 'outlines',
  },
  'repeated-finger': {
    message: 'Two nails have the same finger. Choose a different finger for one of them.',
    remedy: 'outlines',
  },
  'invalid-frame': {
    message: 'One of the outlines is too small or too narrow to read. Make it fit its nail.',
    remedy: 'outlines',
  },
  'frame-outside-image': {
    message:
      'One of the outlines is partly outside the photo. Move it onto its nail, or remove it.',
    remedy: 'outlines',
  },
  'invalid-image': {
    message: 'This photo could not be read. Choose another one.',
    remedy: 'photo',
  },
  'unknown-color': { message: 'The colours could not be worked out. Try again.', remedy: 'retry' },
  'last-color': { message: 'The colours could not be worked out. Try again.', remedy: 'retry' },
  unknown: {
    message: 'Something went wrong while reading the photo. Your outlines are kept.',
    remedy: 'retry',
  },
};

type AnalysisViewProps = {
  title: string;
  draft: PhotoDraft;
  dispatch: Dispatch<PhotoDraftAction>;
};

/** Reads the colours from the photo. Going back or cancelling keeps the outlines. */
export function AnalysisView({ title, draft, dispatch }: AnalysisViewProps) {
  const router = useRouter();
  const artist = usePhotoArtist();
  const { problem, retry } = useAnalysis(draft, dispatch);
  const backToOutlines = () => router.dismissTo('/photo/mark');

  if (problem) {
    const { message, remedy } = problems[problem];
    const remedies: Record<Remedy, () => void> = {
      outlines: backToOutlines,
      photo: () => router.dismissTo('/photo'),
      retry,
    };
    return (
      <Screen title={title} scroll>
        <Notice
          tone="problem"
          message={message}
          actions={[{ label: remedyLabels[remedy], onPress: remedies[remedy] }]}
        />
      </Screen>
    );
  }

  return (
    <Screen
      title={title}
      scroll
      footer={<Button label="Cancel" variant="secondary" onPress={backToOutlines} />}
    >
      <LoadingState label="Finding the colours" />
      <AppText tone="muted" style={styles.centered}>
        {artist
          ? 'An AI is redrawing your nails. This can take a minute or two.'
          : 'Finding the colours and shapes. This can take a few seconds.'}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({ centered: { textAlign: 'center' } });
