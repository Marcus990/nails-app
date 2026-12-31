import { EmptyState, Screen } from '@/components';

export function SettingsScreen() {
  return (
    <Screen title="Settings" scroll>
      <EmptyState
        title="Nothing to set up yet"
        message="Polish type and nail sizes will appear here."
      />
    </Screen>
  );
}
