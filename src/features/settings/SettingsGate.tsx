import type { ReactNode } from 'react';

import { EmptyState, LoadingState, Screen } from '@/components';
import { useSettings, type UseSettings } from '@/library';

type SettingsGateProps = {
  title: string;
  /** Draws the screen once settings can be read and changed. */
  children: (settings: UseSettings) => ReactNode;
};

/** Shows loading and error states until settings are ready. */
export function SettingsGate({ title, children }: SettingsGateProps) {
  const settings = useSettings();
  if (settings.status === 'ready') return children(settings);

  return (
    <Screen title={title} scroll>
      {settings.status === 'loading' ? (
        <LoadingState label="Loading settings" />
      ) : (
        <EmptyState
          title="Settings could not be opened"
          message="Nothing was changed. Try opening them again."
          action={{ label: 'Try again', onPress: settings.retryLoad }}
        />
      )}
    </Screen>
  );
}
