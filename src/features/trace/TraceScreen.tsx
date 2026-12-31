import { router } from 'expo-router';

import { EmptyState, LoadingState, Screen } from '@/components';
import { useLibrary, useSettings } from '@/library';

import { initialSelection } from './traceContent';
import { TraceTool } from './TraceTool';

export type TraceScreenProps = {
  setId: string;
  /** Step to start on. All steps when it is left out or unknown. */
  stepId?: string;
  /** Finger to start on. The first nail of the set when it is left out or unknown. */
  finger?: string;
};

export function TraceScreen({ setId, stepId, finger }: TraceScreenProps) {
  const library = useLibrary();
  const settings = useSettings();

  if (library.status === 'error' || settings.status === 'error')
    return (
      <Screen title="Trace" scroll>
        <EmptyState
          title="This set could not be opened"
          message="Your saved sets are still on this phone. Try opening them again."
          action={{
            label: 'Try again',
            onPress: () => {
              library.retryLoad();
              settings.retryLoad();
            },
          }}
        />
      </Screen>
    );

  if (library.status === 'loading' || settings.status === 'loading')
    return (
      <Screen title="Trace" scroll>
        <LoadingState label="Loading your set" />
      </Screen>
    );

  const set = library.getSet(setId);
  if (!set)
    return (
      <Screen title="Trace" scroll>
        <EmptyState
          title="This set is not on your phone"
          message="It may have been deleted. Open another set to trace it."
          action={{ label: 'Go to My sets', onPress: () => router.navigate('/sets') }}
        />
      </Screen>
    );

  return (
    <TraceTool
      guide={set.guide}
      settings={settings.settings}
      initial={initialSelection(set.guide, { stepId, finger })}
    />
  );
}
