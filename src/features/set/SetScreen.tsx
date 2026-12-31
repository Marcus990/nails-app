import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { getGuide } from '@/catalogue';
import { EmptyState, LoadingState, Screen } from '@/components';
import type { SavedSet } from '@/domain/types';
import { useLibrary, type DeletedSet } from '@/library';
import { spacing } from '@/theme';

import { ColourEditor } from './ColourEditor';
import { SetDetails } from './SetDetails';

export type SetScreenProps = { setId: string };

export function SetScreen({ setId }: SetScreenProps) {
  const router = useRouter();
  const library = useLibrary();
  const [deleted, setDeleted] = useState<DeletedSet>();
  const set = library.getSet(setId);
  const openSets = () => router.dismissTo('/sets');

  if (set)
    return <SavedSetScreen set={set} onDelete={() => setDeleted(library.deleteSet(setId))} />;

  return (
    <Screen scroll>
      {library.status === 'loading' && <LoadingState label="Loading your set" />}
      {library.status === 'error' && (
        <EmptyState
          title="Your set could not be opened"
          message="It is still on this phone. Trying again usually helps."
          action={{ label: 'Try again', onPress: library.retryLoad }}
        />
      )}
      {library.status === 'ready' &&
        (deleted ? (
          <EmptyState
            title="Set deleted"
            message={`Changed your mind? You can bring back ${deleted.set.guide.title} until you leave this screen.`}
            action={{ label: 'Undo', onPress: () => library.restoreSet(deleted) }}
            secondaryAction={{ label: 'Go to My sets', onPress: openSets }}
          />
        ) : (
          <EmptyState
            title="Set not found"
            message="It may have been deleted. Your other sets are in My sets."
            action={{ label: 'Go to My sets', onPress: openSets }}
          />
        ))}
    </Screen>
  );
}

function SavedSetScreen({ set, onDelete }: { set: SavedSet; onDelete: () => void }) {
  const { changeSwatchColour } = useLibrary();
  const { width } = useWindowDimensions();
  const nailsWidth = width - spacing.md * 2;
  const [editedId, setEditedId] = useState<string>();
  const edited = set.guide.swatches.find(({ id }) => id === editedId);
  const stopEditing = () => setEditedId(undefined);
  // Going back leaves the colour editor first, as if it were a screen of its own.
  usePreventRemove(edited !== undefined, stopEditing);

  if (!edited) {
    return (
      <SetDetails
        set={set}
        nailsWidth={nailsWidth}
        onEditColour={({ id }) => setEditedId(id)}
        onDelete={onDelete}
      />
    );
  }
  return (
    <ColourEditor
      guide={set.guide}
      swatch={edited}
      original={getGuide(set.guide.id)?.swatches.find(({ id }) => id === edited.id)}
      nailsWidth={nailsWidth}
      onSave={(colour) => {
        changeSwatchColour(set.id, edited.id, colour);
        stopEditing();
      }}
      onCancel={stopEditing}
    />
  );
}
