import { EmptyState, Screen } from '@/components';

export function PhotoScreen() {
  return (
    <Screen title="From photo" scroll>
      <EmptyState
        title="Start from a photo"
        message="Turning a nail photo into colours and painting steps is coming soon."
      />
    </Screen>
  );
}
