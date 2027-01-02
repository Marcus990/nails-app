import { Stack, useRouter } from 'expo-router';
import { useMemo, useState, type Dispatch } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText, Button, ChipGroup, Notice, Screen, useContentWidth } from '@/components';
import { fingerNames } from '@/domain/fingers';
import { lengthNames, shapeNames } from '@/domain/labels';
import { FINGERS, NAIL_LENGTHS, NAIL_SHAPES } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';
import { spacing } from '@/theme';

import { FrameControls } from './FrameControls';
import { createStage } from './frameGeometry';
import type { PhotoDraft, PhotoDraftAction } from './photoDraft';
import { usePhotoDraft } from './PhotoDraftProvider';
import { PhotoNeeded } from './PhotoNeeded';
import { PhotoStage } from './PhotoStage';
import { SearchView } from './SearchView';
import { useNailSearch } from './useNailSearch';

const TITLE = 'Mark the nails';
const PLACE_OUTLINES =
  'Drag an outline onto each nail. Use the round handles to turn and resize it.';
const CHECK_OUTLINES = 'Is there an outline on every nail? Drag any that is off.';
/** Of the window, which leaves room for the controls below the photo. */
const STAGE_HEIGHT = 0.42;

const fingers = FINGERS.map((value) => ({ value, label: fingerNames[value] }));
const shapes = NAIL_SHAPES.map((value) => ({ value, label: shapeNames[value] }));
const lengths = NAIL_LENGTHS.map((value) => ({ value, label: lengthNames[value] }));

export function MarkScreen() {
  const { draft, dispatch } = usePhotoDraft();
  return draft ? <MarkSteps draft={draft} dispatch={dispatch} /> : <PhotoNeeded title={TITLE} />;
}

type MarkStepsProps = { draft: PhotoDraft; dispatch: Dispatch<PhotoDraftAction> };

function MarkSteps({ draft, dispatch }: MarkStepsProps) {
  const width = useContentWidth();
  const height = Math.round(useWindowDimensions().height * STAGE_HEIGHT);
  const searching = useNailSearch(draft, dispatch);
  if (!searching)
    return <MarkTool draft={draft} dispatch={dispatch} width={width} height={height} />;
  return (
    <SearchView
      title={TITLE}
      photo={draft.photo}
      size={{ width, height }}
      onSkip={() => dispatch({ type: 'searchChanged', search: 'closed' })}
    />
  );
}

type MarkToolProps = MarkStepsProps & { width: number; height: number };

function MarkTool({ draft, dispatch, width, height }: MarkToolProps) {
  const { photo, search, frames, selectedFrameId, shape, length } = draft;
  const router = useRouter();
  const [zoomed, setZoomed] = useState(false);
  // Outlines that the artist placed are mostly right, so the exact controls wait until asked for.
  const [isAdjusting, setIsAdjusting] = useState(search !== 'found');

  const selected = frames.find(({ id }) => id === selectedFrameId);
  const focus = zoomed ? selected?.center : undefined;
  const stage = useMemo(
    () => createStage(photo, { width, height }, focus),
    [photo, width, height, focus],
  );
  const changeFrame = (frame: NailFrame) => dispatch({ type: 'frameChanged', frame });

  return (
    <Screen
      scroll
      pinned={
        <>
          <PhotoStage
            photoUri={photo.uri}
            stage={stage}
            frames={frames}
            selectedFrameId={selectedFrameId}
            shape={shape}
            onSelect={(frameId) => dispatch({ type: 'frameSelected', frameId })}
            onChange={changeFrame}
          />
          {isAdjusting && (
            <Button
              label={zoomed ? 'Show the whole photo' : 'Zoom in on this nail'}
              variant="secondary"
              onPress={() => setZoomed(!zoomed)}
            />
          )}
        </>
      }
      footer={<Button label="Get my steps" onPress={() => router.navigate('/photo/check')} />}
    >
      {/* Swiping back from the left edge would get in the way of dragging a nail there. */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <View style={styles.intro}>
        <AppText variant="display">{search === 'found' ? 'Nails found' : TITLE}</AppText>
        {search === 'failed' && (
          <Notice
            tone="problem"
            message="We could not find the nails. Try again, or mark them yourself."
            actions={[
              {
                label: 'Find the nails again',
                onPress: () => dispatch({ type: 'searchChanged', search: 'open' }),
              },
            ]}
          />
        )}
        <AppText tone="muted">{search === 'found' ? CHECK_OUTLINES : PLACE_OUTLINES}</AppText>
      </View>
      {isAdjusting && selected && (
        <View style={styles.section}>
          <AppText variant="title">{`${fingerNames[selected.finger]} nail`}</AppText>
          <ChipGroup
            label="Which finger is this?"
            options={fingers}
            value={selected.finger}
            onChange={(finger) => dispatch({ type: 'fingerChosen', frameId: selected.id, finger })}
          />
          <FrameControls frame={selected} stage={stage} onChange={changeFrame} />
          <Button
            label="Remove this nail"
            variant="quiet"
            disabled={frames.length === 1}
            onPress={() => dispatch({ type: 'frameRemoved', frameId: selected.id })}
          />
        </View>
      )}
      <View style={styles.section}>
        {isAdjusting ? (
          <>
            <AppText variant="title">All nails</AppText>
            <Button
              label="Add a nail"
              variant="secondary"
              disabled={frames.length === FINGERS.length}
              onPress={() => dispatch({ type: 'frameAdded' })}
            />
            <Button
              label="Reverse the finger order"
              variant="secondary"
              disabled={frames.length === 1}
              onPress={() => dispatch({ type: 'fingersReversed' })}
            />
          </>
        ) : (
          <Button
            label="Fix the outlines"
            variant="secondary"
            onPress={() => setIsAdjusting(true)}
          />
        )}
        <ChipGroup
          label="Shape"
          options={shapes}
          value={shape}
          onChange={(value) => dispatch({ type: 'shapeChosen', shape: value })}
        />
        <ChipGroup
          label="Length"
          options={lengths}
          value={length}
          onChange={(value) => dispatch({ type: 'lengthChosen', length: value })}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.sm },
  section: { gap: spacing.md, paddingTop: spacing.sm },
});
