import { useRouter } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { FlatList, StyleSheet, useWindowDimensions } from 'react-native';

import { EmptyState, LoadingState, Notice, Screen } from '@/components';
import { useLibrary, type RecoveryReason } from '@/library';
import { spacing } from '@/theme';

import { orderSets } from './orderSets';
import { SetCard } from './SetCard';

/** Space beside the nails: the screen's padding and the card's, on both sides. */
const NAILS_INSET = spacing.md * 4;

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
  const { width } = useWindowDimensions();
  const library = useLibrary();
  const { status, sets, recovery, saveError } = library;
  const ordered = useMemo(() => orderSets(sets), [sets]);

  const notices: ReactNode = (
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
  );

  if (status === 'ready' && ordered.length > 0) {
    return (
      <Screen title="My sets">
        {notices}
        <FlatList
          data={ordered}
          keyExtractor={(set) => set.id}
          renderItem={({ item }) => (
            <SetCard
              set={item}
              nailsWidth={width - NAILS_INSET}
              onPress={() => router.push(`/set/${item.id}`)}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          style={styles.fill}
        />
      </Screen>
    );
  }

  return (
    <Screen title="My sets" scroll>
      {notices}
      {status === 'loading' && <LoadingState label="Loading your sets" />}
      {status === 'error' && (
        <EmptyState
          title="Your sets could not be opened"
          message="They are still on this phone. Trying again usually helps."
          action={{ label: 'Try again', onPress: library.retryLoad }}
        />
      )}
      {status === 'ready' && (
        <EmptyState
          title="No saved sets yet"
          message="Start a guide or turn a nail photo into steps. Your sets and progress are kept here."
          action={{ label: 'Browse guides', onPress: () => router.navigate('/') }}
          secondaryAction={{ label: 'Use a photo', onPress: () => router.navigate('/photo') }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: spacing.md, paddingBottom: spacing.md },
});
