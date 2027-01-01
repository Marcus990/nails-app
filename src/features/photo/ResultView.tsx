import { useMemo, type Dispatch } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, ChipGroup, Notice, Screen, TextField } from '@/components';
import { difficultyNames, formatDuration, spokenDuration } from '@/domain/labels';
import type { DrawingLevel } from '@/drawing-service';
import { buildPhotoGuide, DETAILS, type Detail, type PhotoAnalysis } from '@/photo-analysis';
import { spacing } from '@/theme';

import { ColourList } from './ColourList';
import { Comparison } from './Comparison';
import { usePhotoArtist } from './photoArtist';
import {
  currentVersions,
  DEFAULT_TITLE,
  type PhotoDraft,
  type PhotoDraftAction,
} from './photoDraft';
import { useSaveDraft } from './useSaveDraft';

/** Longer names would be cut off in most places that show them. */
const MAX_TITLE_LENGTH = 60;

const detailNames: Record<Detail, string> = {
  simple: 'Simple',
  balanced: 'Balanced',
  detailed: 'Detailed',
};
const details = DETAILS.map((value) => ({ value, label: detailNames[value] }));

const levels: readonly { value: DrawingLevel; label: string }[] = [
  { value: 'faithful', label: 'Like the photo' },
  { value: 'easier', label: 'Easier to paint' },
];

/** What the user has to look for when they compare the drawing with the photo. */
const checkingAdvice: Record<DrawingLevel, string> = {
  faithful:
    'This is a draft to check, not a perfect copy. Compare each nail with the photo and correct the colours that are wrong.',
  easier:
    'This is a draft to check, with fewer and simpler shapes than the photo. Correct the colours that are wrong.',
};

type ResultViewProps = {
  title: string;
  draft: PhotoDraft;
  analysis: PhotoAnalysis;
  dispatch: Dispatch<PhotoDraftAction>;
};

/** The drawn set against the photo, with ways to correct its colours before it is saved. */
export function ResultView({ title, draft, analysis, dispatch }: ResultViewProps) {
  const { id, shape, length, level } = draft;
  const guide = useMemo(
    () => buildPhotoGuide({ analysis, id, title: DEFAULT_TITLE, shape, length }),
    [analysis, id, shape, length],
  );
  const artist = usePhotoArtist();
  const { status, retryLoad, save } = useSaveDraft(draft, dispatch);
  const stepCount = `${guide.steps.length} ${guide.steps.length === 1 ? 'step' : 'steps'}`;
  const summary = (duration: string) =>
    `${stepCount}, ${difficultyNames[guide.difficulty].toLowerCase()}, about ${duration}`;

  return (
    <Screen
      scroll
      pinned={<Comparison draft={draft} guide={guide} />}
      footer={
        status === 'error' ? (
          <Notice
            tone="problem"
            message="Your saved sets did not load, so this one cannot be saved yet."
            actions={[{ label: 'Try again', onPress: retryLoad }]}
          />
        ) : (
          <Button
            label="Save and start painting"
            loading={status === 'loading'}
            onPress={() => save({ ...guide, title: draft.title.trim() || DEFAULT_TITLE })}
          />
        )
      }
    >
      <View style={styles.section}>
        <AppText variant="display">{title}</AppText>
        <AppText>{checkingAdvice[level]}</AppText>
        <AppText tone="muted" accessibilityLabel={summary(spokenDuration(guide.minutes))}>
          {summary(formatDuration(guide.minutes))}
        </AppText>
      </View>
      {artist && analysis.source === 'drawn' && (
        <ChipGroup
          label="Version"
          options={levels}
          value={level}
          onChange={(chosen) => dispatch({ type: 'levelChosen', level: chosen })}
        />
      )}
      {artist && analysis.source === 'traced' && (
        <Notice
          message="The AI could not redraw these nails, so your phone read the photo by itself. That is less exact."
          actions={[
            { label: 'Ask the AI again', onPress: () => dispatch({ type: 'analysisRestarted' }) },
          ]}
        />
      )}
      <View style={styles.section}>
        <AppText variant="title">Colours</AppText>
        <AppText tone="muted">Tap a colour to remove it or merge it into another.</AppText>
        <ColourList
          analysis={analysis}
          onChange={(changed) => dispatch({ type: 'coloursChanged', analysis: changed })}
          onUndo={
            currentVersions(draft).length > 1
              ? () => dispatch({ type: 'colourChangeUndone' })
              : undefined
          }
        />
      </View>
      {/* A drawing has no levels: it already is what someone would paint. */}
      {analysis.source === 'traced' && (
        <View style={styles.section}>
          <AppText variant="title">Detail</AppText>
          <ChipGroup
            label="How much of the photo to keep"
            options={details}
            value={draft.detail}
            onChange={(detail) => dispatch({ type: 'detailChosen', detail })}
          />
          <AppText variant="caption" tone="muted">
            Another level reads the photo again and drops your colour changes.
          </AppText>
        </View>
      )}
      <TextField
        label="Name of the set"
        value={draft.title}
        maxLength={MAX_TITLE_LENGTH}
        selectTextOnFocus
        onChangeText={(text) => dispatch({ type: 'titleChanged', title: text })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.sm, paddingTop: spacing.sm } });
