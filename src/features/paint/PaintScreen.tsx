import { router } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { EmptyState, Screen } from '@/components';
import { useLibrary, useSettings } from '@/library';
import { useTheme } from '@/theme';

import { PaintSteps } from './PaintSteps';

export type PaintScreenProps = { setId: string };

export function PaintScreen({ setId }: PaintScreenProps) {
  const { status, getSet, retryLoad } = useLibrary();
  const { status: settingsStatus, settings } = useSettings();
  const colors = useTheme();

  if (status === 'error') {
    return (
      <Screen title="Paint" scroll>
        <EmptyState
          title="Your sets could not be loaded"
          message="They are still on this phone. Try loading them again."
          action={{ label: 'Try again', onPress: retryLoad }}
        />
      </Screen>
    );
  }

  // Settings that cannot be read fall back to the defaults, which must not stop anyone painting.
  if (status === 'loading' || settingsStatus === 'loading') {
    return (
      <Screen title="Paint" scroll>
        <ActivityIndicator accessibilityLabel="Loading your set" color={colors.text} />
      </Screen>
    );
  }

  const set = getSet(setId);
  if (!set) {
    return (
      <Screen title="Paint" scroll>
        <EmptyState
          title="This set is not on your phone"
          message="It may have been deleted. Your other sets are in My sets."
          action={{ label: 'Go to My sets', onPress: () => router.dismissTo('/sets') }}
        />
      </Screen>
    );
  }

  return <PaintSteps key={set.id} set={set} polishSystem={settings.polishSystem} />;
}
