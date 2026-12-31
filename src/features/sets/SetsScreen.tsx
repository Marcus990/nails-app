import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { EmptyState, ListScreen, LoadingState, Notice } from '@/components';
import type { SavedSet } from '@/domain/types';
import { useLibrary, type RecoveryReason } from '@/library';

import { orderSets } from './orderSets';
import { SetCard } from './SetCard';

/** Every set is its own Skia canvas, so only the cards on screen and a few around it are mounted. */
const MOUNTED_CARDS = { initialNumToRender: 3, maxToRenderPerBatch: 2, windowSize: 2 };

const setKey = (set: SavedSet) => set.id;

const recoveryMessages: Record<RecoveryReason, string> = {
  unreadable:
    'Your saved sets were damaged and could not be opened. A copy of the data is kept on this phone.',
  'newer-version':
    'Your saved sets were made by a newer version of this app, so this version cannot open them. A copy is kept on this phone.',
  partial:
    'Some saved sets were damaged and could not be opened. The others are fine. A copy of the data is kept on this phone.',
};

export function SetsScreen() {
  const router = useRouter();
  const library = useLibrary();
  const { sets, recovery, saveError } = library;
  const ordered = useMemo(() => orderSets(sets), [sets]);
  const openSet = useCallback(
    (setId: string) => router.navigate({ pathname: '/set/[setId]', params: { setId } }),
    [router],
  );

  return (
    <ListScreen
      {...MOUNTED_CARDS}
      title="My sets"
      header={
        <>
          {recovery && (
            <Notice
              message={recoveryMessages[recovery.reason]}
              tone="problem"
              actions={[{ label: 'Dismiss', onPress: library.dismissRecovery }]}
            />
          )}
          {saveError && (
            <Notice
              message="Your latest changes are not saved on this phone yet."
              tone="problem"
              actions={[{ label: 'Save again', onPress: library.retrySave }]}
            />
          )}
        </>
      }
      data={ordered}
      keyExtractor={setKey}
      renderItem={({ item }) => <SetCard set={item} onOpen={openSet} />}
      empty={<NoSets />}
    />
  );
}

/** Says why there is nothing to list, and what to do about it. */
function NoSets() {
  const router = useRouter();
  const { status, retryLoad } = useLibrary();
  if (status === 'loading') return <LoadingState label="Loading your sets" />;
  if (status === 'error') {
    return (
      <EmptyState
        title="Your sets could not be opened"
        message="They are still on this phone. Trying again usually helps."
        action={{ label: 'Try again', onPress: retryLoad }}
      />
    );
  }
  return (
    <EmptyState
      title="No saved sets yet"
      message="Start a guide or turn a nail photo into steps. Your sets and progress are kept here."
      action={{ label: 'Browse guides', onPress: () => router.navigate('/') }}
      secondaryAction={{ label: 'Use a photo', onPress: () => router.navigate('/photo') }}
    />
  );
}
