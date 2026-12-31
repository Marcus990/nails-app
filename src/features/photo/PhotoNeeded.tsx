import { useRouter } from 'expo-router';

import { EmptyState, Screen } from '@/components';

/** Shown when a later step is opened without a photo, such as from a link. */
export function PhotoNeeded({ title }: { title: string }) {
  const router = useRouter();
  return (
    <Screen title={title} scroll>
      <EmptyState
        title="There is no photo yet"
        message="Choose a photo of nails to start."
        action={{ label: 'Go to From photo', onPress: () => router.dismissTo('/photo') }}
      />
    </Screen>
  );
}
