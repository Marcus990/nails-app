import { EmptyState, Screen } from '@/components';

export function SetsScreen() {
  return (
    <Screen title="My sets" scroll>
      <EmptyState title="No saved sets yet" message="Sets you save will appear here." />
    </Screen>
  );
}
